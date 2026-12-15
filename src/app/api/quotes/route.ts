import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, leads, properties, quotes, units } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { calculateTelanganaCostSheet } from "@/lib/telangana-cost";

export async function POST(request: Request) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { leadId, propertyId, unitId, discountAmount } = await request.json();
  if (!leadId || !propertyId) {
    return NextResponse.json({ error: "leadId and propertyId required" }, { status: 400 });
  }

  const [prop] = await db.select().from(properties).where(eq(properties.id, propertyId));
  if (!prop) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  let basePrice = prop.basePrice;
  if (unitId) {
    const [u] = await db.select().from(units).where(eq(units.id, unitId));
    if (u) basePrice = u.price;
  }

  const discount = Math.max(0, Number(discountAmount || 0));
  const netAgreementValue = Math.max(0, basePrice - discount);

  const costSheet = calculateTelanganaCostSheet({
    agreementValue: netAgreementValue,
    govtGuidelineValue: prop.govtGuidelineValue,
    jurisdiction: prop.jurisdiction,
    hasOc: prop.hasOc,
    superBuiltupSqft: prop.superBuiltupSqft,
    monthlyMaintenance: prop.monthlyMaintenance,
    carParkingFee: prop.carParkingFee,
    clubhouseFee: prop.clubhouseFee,
    corpusFundPerSqft: prop.corpusFundPerSqft,
    legalCharges: prop.legalCharges,
  });

  const milestones = [
    { label: "Booking Token", pct: 10, amount: Math.round(costSheet.allInclusiveTotal * 0.1) },
    { label: "Agreement of Sale", pct: 20, amount: Math.round(costSheet.allInclusiveTotal * 0.2) },
    { label: "Plinth / Slab Stage", pct: 25, amount: Math.round(costSheet.allInclusiveTotal * 0.25) },
    { label: "Finishing & Flooring", pct: 25, amount: Math.round(costSheet.allInclusiveTotal * 0.25) },
    { label: "Registration & Handover", pct: 20, amount: Math.round(costSheet.allInclusiveTotal * 0.2) },
  ];

  const [quote] = await db
    .insert(quotes)
    .values({
      leadId,
      propertyId,
      unitId: unitId ?? null,
      agentId: user.id,
      basePrice,
      discountAmount: discount,
      allInclusiveTotal: costSheet.allInclusiveTotal,
      milestones,
    })
    .returning();

  await db.insert(leadActivities).values({
    leadId,
    actorId: user.id,
    activityType: "whatsapp_sent",
    payload: {
      message: `Generated Branded Cost Sheet Quote (${quote.id.slice(0, 8)}) — All-Inclusive Total ₹${costSheet.allInclusiveTotal.toLocaleString("en-IN")}`,
      quoteId: quote.id,
      actorName: user.name,
    },
  });

  await db.update(leads).set({ lastActivityAt: new Date() }).where(eq(leads.id, leadId));

  return NextResponse.json({
    quote,
    pdfUrl: `/api/quotes/${quote.id}/pdf`,
  });
}
