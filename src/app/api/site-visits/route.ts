import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leads, properties, siteVisits, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { upsertLeadWithActivity } from "@/lib/lead-engine";

export async function GET() {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allVisits = await db.select().from(siteVisits).orderBy(desc(siteVisits.createdAt));
  const allLeads = await db.select().from(leads);
  const allProps = await db.select().from(properties);
  const allUsers = await db.select().from(users);

  const leadMap = new Map(allLeads.map((l) => [l.id, l]));
  const propMap = new Map(allProps.map((p) => [p.id, p]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  const scoped = allVisits
    .map((v) => {
      const lead = leadMap.get(v.leadId);
      const prop = propMap.get(v.propertyId);
      const agent = lead?.assignedAgentId ? userMap.get(lead.assignedAgentId) : null;
      return {
        ...v,
        leadName: lead?.name ?? "Unknown",
        leadPhone: lead?.phone ?? "",
        assignedAgentId: lead?.assignedAgentId ?? null,
        agentName: agent?.name ?? "Unassigned",
        propertyTitle: prop?.title ?? "Property",
      };
    })
    .filter((v) => user.role === "super_admin" || v.assignedAgentId === user.id);

  return NextResponse.json({ siteVisits: scoped });
}

export async function POST(request: Request) {
  await ensureDbInitialized();
  const body = await request.json();
  const { name, phone, propertyId, visitDate, timeSlot, visitMode, utmSource, utmMedium, utmCampaign } = body;

  if (!name || !phone || !propertyId || !visitDate || !timeSlot) {
    return NextResponse.json({ error: "All site visit fields are required" }, { status: 400 });
  }

  // Enforce exclusive slot booking (no double-booking)
  const conflicting = await db
    .select()
    .from(siteVisits)
    .where(
      and(
        eq(siteVisits.propertyId, propertyId),
        eq(siteVisits.visitDate, visitDate),
        eq(siteVisits.timeSlot, timeSlot),
        ne(siteVisits.status, "cancelled")
      )
    );

  if (conflicting.length > 0) {
    return NextResponse.json(
      { error: "This time slot is already booked. Please choose another available slot." },
      { status: 409 }
    );
  }

  const lead = await upsertLeadWithActivity({
    name,
    phone,
    propertyId,
    leadSource: "site_visit",
    stage: "site_visit_scheduled",
    utmSource,
    utmMedium,
    utmCampaign,
    activityType: "slot_booked",
    activityPayload: {
      visitDate,
      timeSlot,
      visitMode: visitMode || "in_person",
      message: `Site visit booked for ${visitDate} at ${timeSlot} (${visitMode || "in_person"})`,
    },
  });

  const [visit] = await db
    .insert(siteVisits)
    .values({
      leadId: lead.id,
      propertyId,
      visitDate,
      timeSlot,
      visitMode: visitMode || "in_person",
      status: "scheduled",
    })
    .returning();

  return NextResponse.json({ lead, visit }, { status: 201 });
}
