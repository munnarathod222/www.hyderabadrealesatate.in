import bcrypt from "bcryptjs";
import { eq, inArray, like } from "drizzle-orm";
import { db } from "./index";
import { leads, properties, units, users } from "./schema";

const LOCALITY_COMMUTES: Record<string, { hub: string; mins: number; km: number }[]> = {
  Gachibowli: [
    { hub: "Financial District", mins: 8, km: 4 },
    { hub: "Gachibowli", mins: 4, km: 2 },
    { hub: "HITEC City", mins: 14, km: 7 },
    { hub: "ORR Exit", mins: 5, km: 2 },
    { hub: "Shamshabad Airport", mins: 28, km: 26 },
  ],
  Kokapet: [
    { hub: "Kokapet", mins: 3, km: 1 },
    { hub: "Financial District", mins: 10, km: 5 },
    { hub: "Gachibowli", mins: 14, km: 8 },
    { hub: "ORR Exit", mins: 4, km: 2 },
    { hub: "Shamshabad Airport", mins: 25, km: 24 },
  ],
  Miyapur: [
    { hub: "HITEC City", mins: 22, km: 11 },
    { hub: "Gachibowli", mins: 26, km: 14 },
    { hub: "Medchal", mins: 28, km: 18 },
    { hub: "ORR Exit", mins: 12, km: 7 },
  ],
  "HITEC City": [
    { hub: "HITEC City", mins: 3, km: 1 },
    { hub: "Gachibowli", mins: 10, km: 5 },
    { hub: "Financial District", mins: 15, km: 8 },
    { hub: "ORR Exit", mins: 11, km: 6 },
  ],
  "Financial District": [
    { hub: "Financial District", mins: 4, km: 2 },
    { hub: "Gachibowli", mins: 9, km: 5 },
    { hub: "Kokapet", mins: 7, km: 4 },
    { hub: "ORR Exit", mins: 4, km: 2 },
  ],
  "Jubilee Hills": [
    { hub: "HITEC City", mins: 14, km: 6 },
    { hub: "Gachibowli", mins: 20, km: 10 },
    { hub: "Financial District", mins: 22, km: 12 },
    { hub: "ORR Exit", mins: 18, km: 11 },
  ],
  Mokila: [
    { hub: "Kokapet", mins: 16, km: 11 },
    { hub: "Financial District", mins: 20, km: 14 },
    { hub: "ORR Exit", mins: 9, km: 6 },
  ],
  Shamshabad: [
    { hub: "Shamshabad Airport", mins: 8, km: 5 },
    { hub: "ORR Exit", mins: 5, km: 3 },
    { hub: "Financial District", mins: 24, km: 22 },
  ],
  Madhapur: [
    { hub: "HITEC City", mins: 5, km: 2 },
    { hub: "Gachibowli", mins: 13, km: 6 },
    { hub: "Financial District", mins: 18, km: 9 },
    { hub: "ORR Exit", mins: 14, km: 8 },
  ],
};

export async function backfillV2DataIfNeeded(): Promise<void> {
  // Remove legacy seeded credentials and ensure default admin / admin123 exists
  await db
    .delete(users)
    .where(inArray(users.email, ["admin@propmart.in", "suresh@propmart.in", "ananya@propmart.in"]));

  const existingAdmin = await db.select().from(users).where(eq(users.email, "admin"));
  if (existingAdmin.length === 0) {
    const adminHash = await bcrypt.hash("admin123", 10);
    await db.insert(users).values({
      email: "admin",
      name: "Admin",
      phone: "+91 98490 00000",
      role: "super_admin",
      passwordHash: adminHash,
      isActive: true,
    });
  }

  // Remove all dummy seeded leads (@example.com) so only real leads remain
  await db.delete(leads).where(like(leads.email, "%@example.com"));

  const allProps = await db.select().from(properties);
  for (const p of allProps) {
    // Fix legacy Keesara 2BHK listing if it was created before v3
    if (p.slug.startsWith("keesara-2bhk")) {
      if (
        p.propertyType !== "independent_house" ||
        (p.panoramaUrl && p.panoramaUrl.includes("unsplash.com"))
      ) {
        await db
          .update(properties)
          .set({
            propertyType: "independent_house",
            reviewCount: 0,
            rating: "0.0",
            panoramaUrl:
              p.panoramaUrl && p.panoramaUrl.includes("unsplash.com") ? null : p.panoramaUrl,
          })
          .where(eq(properties.id, p.id));
      }
      const existingUnits = await db.select().from(units).where(eq(units.propertyId, p.id));
      if (existingUnits.length > 1) {
        await db.delete(units).where(eq(units.propertyId, p.id));
        await db.insert(units).values({
          propertyId: p.id,
          towerOrPhase: "Independent House",
          floorOrRow: 1,
          unitNumber: "House #1",
          unitType: p.bhkConfig,
          carpetAreaSqft: p.carpetAreaSqft,
          superBuiltupSqft: p.superBuiltupSqft,
          facing: p.facing,
          price: p.basePrice,
          status: "available",
          compassBearing: 90,
          vastuScore: 100,
          vastuNotes: "100% Vastu Compliant Independent House",
          vastuDetails: {
            score: 100,
            compassBearing: 90,
            mainEntrance: `${p.facing} Facing Main Door`,
            notes: "100% Vastu Compliant Independent House",
          },
        });
      }
      continue;
    }
    const needsCommute = !p.commuteHubs || p.commuteHubs.length === 0;
    const needsGuideline = !p.govtGuidelineValue || p.govtGuidelineValue === 0;
    if (needsCommute || needsGuideline || !p.panoramaUrl) {
      const hubs = LOCALITY_COMMUTES[p.locality] || [
        { hub: "Financial District", mins: 18, km: 9 },
        { hub: "HITEC City", mins: 22, km: 12 },
        { hub: "ORR Exit", mins: 6, km: 3 },
      ];
      const isGramPanchayat = ["Mokila", "Shamshabad"].includes(p.locality);
      await db
        .update(properties)
        .set({
          jurisdiction: isGramPanchayat ? "gram_panchayat" : "ghmc",
          hasOc: p.possessionStatus === "ready_to_move",
          govtGuidelineValue: Math.round(p.basePrice * 0.72),
          commuteHubs: hubs,
          panoramaUrl:
            p.panoramaUrl ||
            "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=80",
        })
        .where(eq(properties.id, p.id));
    }
  }

  // Ensure units have realistic compass bearings & Vastu scores
  const allUnits = await db.select().from(units);
  for (const u of allUnits) {
    if (u.vastuScore === 92 && u.facing !== "East") {
      const bearing =
        u.facing === "North-East"
          ? 45
          : u.facing === "North"
          ? 0
          : u.facing === "West"
          ? 270
          : u.facing === "South"
          ? 180
          : 90;
      const score =
        u.facing === "East" || u.facing === "North-East"
          ? 94
          : u.facing === "North"
          ? 90
          : 82;
      const notes =
        u.facing === "East" || u.facing === "North-East"
          ? `${score}% Vastu Compliant: ${u.facing} Entry, South-East Kitchen`
          : `${score}% Vastu Compliant: ${u.facing} Entry, North-East Master`;
      await db
        .update(units)
        .set({ compassBearing: bearing, vastuScore: score, vastuNotes: notes })
        .where(eq(units.id, u.id));
    }
  }

  // No fake intent scores — intentScore is driven solely by real buyer_events
}
