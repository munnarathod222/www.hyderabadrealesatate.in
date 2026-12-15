import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { commissionPayouts, leads, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payouts = await db
    .select()
    .from(commissionPayouts)
    .orderBy(desc(commissionPayouts.createdAt));
  const allLeads = await db.select().from(leads);
  const allProps = await db.select().from(properties);

  const leadMap = new Map(allLeads.map((l) => [l.id, l]));
  const propMap = new Map(allProps.map((p) => [p.id, p]));

  const hydrated = payouts.map((p) => ({
    ...p,
    leadName: leadMap.get(p.leadId)?.name ?? "Buyer",
    propertyTitle: p.propertyId ? propMap.get(p.propertyId)?.title ?? "Property" : "Property",
  }));

  return NextResponse.json({ payouts: hydrated });
}

export async function POST(request: Request) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const dealValue = Number(body.dealValue || 0);
  const grossPct = Number(body.grossBrokeragePct ?? 2.0);
  const grossAmount = Math.round((dealValue * grossPct) / 100);

  const [created] = await db
    .insert(commissionPayouts)
    .values({
      leadId: body.leadId,
      propertyId: body.propertyId ?? null,
      dealValue,
      grossBrokeragePct: String(grossPct),
      grossBrokerageAmount: grossAmount,
      closingAgentId: body.closingAgentId ?? user.id,
      closingAgentPct: String(body.closingAgentPct ?? 50),
      presalesCallerName: body.presalesCallerName || "Pre-Sales Desk",
      presalesPct: String(body.presalesPct ?? 25),
      channelPartnerName: body.channelPartnerName || "Direct / None",
      channelPartnerPct: String(body.channelPartnerPct ?? 25),
      milestone1Status: "pending",
      milestone2Status: "pending",
    })
    .returning();

  return NextResponse.json({ payout: created }, { status: 201 });
}
