import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { buyerEvents, leads, properties } from "@/db/schema";

const EVENT_POINTS: Record<string, number> = {
  property_view: 8,
  emi_calc: 25,
  whatsapp_cart: 40,
  cost_sheet_open: 20,
};

export async function POST(request: Request) {
  await ensureDbInitialized();
  const { leadId, sessionId, propertyId, eventType } = await request.json();

  if (!sessionId || !eventType || !EVENT_POINTS[eventType]) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }

  const points = EVENT_POINTS[eventType];
  await db.insert(buyerEvents).values({
    leadId: leadId ?? null,
    sessionId: String(sessionId),
    propertyId: propertyId ?? null,
    eventType,
    points,
  });

  if (eventType === "property_view" && propertyId) {
    await db
      .update(properties)
      .set({ viewsToday: sql`${properties.viewsToday} + 1` })
      .where(eq(properties.id, propertyId));
  }

  if (leadId) {
    const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
    if (lead) {
      const nextScore = Math.min(100, (lead.intentScore || 0) + points);
      await db
        .update(leads)
        .set({
          intentScore: nextScore,
          isHotLead: nextScore >= 80,
          lastActivityAt: new Date(),
        })
        .where(eq(leads.id, leadId));
    }
  }

  return NextResponse.json({ ok: true, points });
}
