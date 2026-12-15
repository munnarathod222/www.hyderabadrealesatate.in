import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, leads, properties, siteVisits, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { upsertLeadWithActivity } from "@/lib/lead-engine";

export async function GET() {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allLeads =
    user.role === "super_admin"
      ? await db.select().from(leads).orderBy(desc(leads.lastActivityAt))
      : await db
          .select()
          .from(leads)
          .where(eq(leads.assignedAgentId, user.id))
          .orderBy(desc(leads.lastActivityAt));

  const allProps = await db.select().from(properties);
  const allAgents = await db.select().from(users);
  const allVisits = await db.select().from(siteVisits).orderBy(desc(siteVisits.createdAt));
  const allActivities = await db.select().from(leadActivities).orderBy(desc(leadActivities.createdAt));

  const propMap = new Map(allProps.map((p) => [p.id, p]));
  const agentMap = new Map(allAgents.map((a) => [a.id, a]));

  const visitsByLead = new Map<string, typeof allVisits>();
  for (const v of allVisits) {
    const arr = visitsByLead.get(v.leadId) ?? [];
    arr.push(v);
    visitsByLead.set(v.leadId, arr);
  }

  const activitiesByLead = new Map<string, typeof allActivities>();
  for (const act of allActivities) {
    const arr = activitiesByLead.get(act.leadId) ?? [];
    arr.push(act);
    activitiesByLead.set(act.leadId, arr);
  }

  const enriched = allLeads.map((l) => {
    const prop = l.propertyId ? propMap.get(l.propertyId) : null;
    const agent = l.assignedAgentId ? agentMap.get(l.assignedAgentId) : null;
    return {
      ...l,
      propertyTitle: prop?.title ?? "General Inquiry",
      propertySlug: prop?.slug ?? null,
      propertyLocality: prop?.locality ?? "Hyderabad",
      agentName: agent?.name ?? "Unassigned",
      siteVisits: visitsByLead.get(l.id) ?? [],
      activities: activitiesByLead.get(l.id) ?? [],
    };
  });

  return NextResponse.json({ leads: enriched });
}

export async function POST(request: Request) {
  await ensureDbInitialized();
  const body = await request.json();

  if (!body.name || !body.phone) {
    return NextResponse.json({ error: "Name and phone are required" }, { status: 400 });
  }

  const lead = await upsertLeadWithActivity({
    name: body.name,
    phone: body.phone,
    email: body.email,
    propertyId: body.propertyId,
    assignedAgentId: body.assignedAgentId,
    dealValue: body.dealValue !== undefined ? Number(body.dealValue) : undefined,
    nextFollowupAt: body.nextFollowupAt,
    leadSource: body.leadSource || "callback",
    stage: body.stage || "new_lead",
    utmSource: body.utmSource,
    utmMedium: body.utmMedium,
    utmCampaign: body.utmCampaign,
    activityType: body.leadSource === "manual" ? "note" : "callback_requested",
    activityPayload: {
      message:
        body.note ||
        (body.leadSource === "callback"
          ? "Callback request raised by customer"
          : "Lead created in PropMart CRM"),
    },
  });

  return NextResponse.json({ lead }, { status: 201 });
}
