import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, desc, eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { properties, propertyMedia, units } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await ensureDbInitialized();
  const allProps = await db
    .select()
    .from(properties)
    .orderBy(desc(properties.isTopSeller), asc(properties.createdAt));
  const allMedia = await db
    .select()
    .from(propertyMedia)
    .orderBy(asc(propertyMedia.sortOrder));

  const mediaByProp = new Map<string, typeof allMedia>();
  for (const m of allMedia) {
    const list = mediaByProp.get(m.propertyId) ?? [];
    list.push(m);
    mediaByProp.set(m.propertyId, list);
  }

  const result = allProps.map((p) => ({
    ...p,
    media: mediaByProp.get(p.id) ?? [],
  }));

  return NextResponse.json({ properties: result });
}

export async function POST(request: Request) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  if (!body.title) {
    return NextResponse.json({ error: "Property title is required" }, { status: 400 });
  }

  const slug =
    body.slug ||
    String(body.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
      "-" +
      Math.floor(100 + Math.random() * 900);

  const basePrice = Number(body.basePrice) || 12000000;
  const superBuiltupSqft = Number(body.superBuiltupSqft) || 1500;
  const carpetAreaSqft = Number(body.carpetAreaSqft) || Math.round(superBuiltupSqft * 0.78);
  const pricePerSqft =
    Number(body.pricePerSqft) || Math.round(basePrice / Math.max(1, superBuiltupSqft));
  const loadingPct =
    body.loadingPct !== undefined
      ? String(body.loadingPct)
      : (((superBuiltupSqft - carpetAreaSqft) / Math.max(1, superBuiltupSqft)) * 100).toFixed(2);

  const [created] = await db
    .insert(properties)
    .values({
      slug,
      title: body.title,
      developerName: body.developerName || "PropMart Partner",
      propertyType: body.propertyType || "apartment",
      locality: body.locality || "Gachibowli",
      address: body.address || `${body.locality || "Gachibowli"}, Hyderabad`,
      possessionStatus: body.possessionStatus || "ready_to_move",
      possessionDate: body.possessionDate || "Ready to Move",
      reraId: body.reraId || "P02400009999",
      reraVerified: body.reraVerified !== false,
      basePrice,
      pricePerSqft,
      carpetAreaSqft,
      superBuiltupSqft,
      loadingPct,
      facing: body.facing || "East",
      bhkConfig: body.bhkConfig || "3 BHK",
      bedrooms: Number(body.bedrooms ?? 3),
      bathrooms: Number(body.bathrooms ?? 3),
      parkingSlots: Number(body.parkingSlots ?? 2),
      monthlyMaintenance: Number(body.monthlyMaintenance ?? 0),
      rating: body.rating !== undefined ? String(body.rating) : "0.0",
      reviewCount: Number(body.reviewCount ?? 0),
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      highlights: Array.isArray(body.highlights) ? body.highlights : [],
      description: body.description || "",
      flashDealTitle: body.flashDealTitle || null,
      flashDealExpiresAt: body.flashDealExpiresAt ? new Date(body.flashDealExpiresAt) : null,
      priceDropAmount: Number(body.priceDropAmount || 0),
      isTopSeller: Boolean(body.isTopSeller),
      viewsToday: 0,
      jurisdiction: body.jurisdiction || "ghmc",
      hasOc: body.hasOc !== undefined ? Boolean(body.hasOc) : body.possessionStatus === "ready_to_move",
      govtGuidelineValue: Number(body.govtGuidelineValue || Math.round(basePrice * 0.72)),
      carParkingFee: Number(body.carParkingFee ?? 0),
      clubhouseFee: Number(body.clubhouseFee ?? 0),
      corpusFundPerSqft: Number(body.corpusFundPerSqft ?? 0),
      legalCharges: Number(body.legalCharges ?? 0),
      commuteHubs: Array.isArray(body.commuteHubs) ? body.commuteHubs : [],
      panoramaUrl: body.panoramaUrl || null,
      mapsUrl: body.mapsUrl || null,
      vastuDetails: body.vastuDetails || {},
      assignedAgentId: body.assignedAgentId || null,
    })
    .returning();

  // Media rows (only what admin actually provided)
  const mediaList = Array.isArray(body.media) ? body.media : [];
  const insertedMedia =
    mediaList.length > 0
      ? await db
          .insert(propertyMedia)
          .values(
            mediaList.map(
              (
                m: { mediaType?: string; url: string; title?: string; storageKey?: string },
                idx: number
              ) => ({
                propertyId: created.id,
                mediaType: m.mediaType || "image",
                url: m.url,
                storageKey: m.storageKey ?? null,
                title: m.title || "Property Media",
                sortOrder: idx,
              })
            )
          )
          .returning()
      : [];

  // Unit Generation: Single Unit (Independent House / Villa) vs Multi-Unit Matrix
  const vastuScore = Number(body.vastuDetails?.score ?? 100);
  const compassBearing = Number(body.vastuDetails?.compassBearing ?? 90);
  const vastuNotes = body.vastuDetails?.notes || `${created.facing} Facing`;
  const vastuDetails = body.vastuDetails || {};

  const unitRows = [];
  if (body.unitConfig?.mode === "single" || created.propertyType === "independent_house") {
    unitRows.push({
      propertyId: created.id,
      towerOrPhase: created.propertyType === "independent_house" ? "Independent House" : "Single Unit",
      floorOrRow: 1,
      unitNumber: body.unitConfig?.singleUnitLabel || "House #1",
      unitType: created.bhkConfig,
      carpetAreaSqft: created.carpetAreaSqft,
      superBuiltupSqft: created.superBuiltupSqft,
      facing: created.facing,
      price: created.basePrice,
      status: "available",
      compassBearing,
      vastuScore,
      vastuNotes,
      vastuDetails,
    });
  } else {
    const towerOrPhase = body.unitConfig?.towerOrPhase || "Tower A";
    const floorsCount = Math.min(10, Math.max(1, Number(body.unitConfig?.floors ?? 3)));
    const unitsPerFloor = Math.min(6, Math.max(1, Number(body.unitConfig?.unitsPerFloor ?? 4)));
    const startFloor = Number(body.unitConfig?.startFloor ?? 10);

    for (let f = 0; f < floorsCount; f++) {
      const floorNum = startFloor + floorsCount - 1 - f;
      for (let u = 1; u <= unitsPerFloor; u++) {
        const unitNumber =
          created.propertyType === "plot"
            ? `P-${floorNum}${u}`
            : created.propertyType === "commercial"
            ? `B-${floorNum}${u}`
            : `${floorNum}0${u}`;
        unitRows.push({
          propertyId: created.id,
          towerOrPhase,
          floorOrRow: floorNum,
          unitNumber,
          unitType: created.bhkConfig,
          carpetAreaSqft: created.carpetAreaSqft,
          superBuiltupSqft: created.superBuiltupSqft,
          facing: created.facing,
          price: created.basePrice + f * 100000,
          status: "available",
          compassBearing,
          vastuScore,
          vastuNotes,
          vastuDetails,
        });
      }
    }
  }

  const insertedUnits = await db.insert(units).values(unitRows).returning();

  // Re-fetch property so trigger-computed availableUnitsCount & totalUnitsCount are included
  const [hydrated] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, created.id));

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/crm");

  return NextResponse.json(
    {
      property: { ...hydrated, media: insertedMedia },
      units: insertedUnits,
    },
    { status: 201 }
  );
}
