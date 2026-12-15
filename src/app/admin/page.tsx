import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, leads, properties, propertyMedia, siteVisits, units, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { UnifiedPortalClient, type PortalTab } from "@/components/portal/UnifiedPortalClient";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    redirect("/login");
  }

  const sp = await searchParams;
  const tabMap: Record<string, PortalTab> = {
    pipeline: "pipeline",
    callbacks: "callbacks",
    properties: "properties",
    matrix: "matrix",
    visits: "visits",
    agents: "agents",
    analytics: "analytics",
    settings: "settings",
  };
  const initialTab: PortalTab = (sp.tab && tabMap[sp.tab]) || "pipeline";

  const allProps = await db.select().from(properties).orderBy(asc(properties.createdAt));
  const allMedia = await db.select().from(propertyMedia);
  const allUnits = await db.select().from(units).orderBy(desc(units.floorOrRow), asc(units.unitNumber));
  const allLeads =
    user.role === "super_admin"
      ? await db.select().from(leads).orderBy(desc(leads.lastActivityAt))
      : await db
          .select()
          .from(leads)
          .where(eq(leads.assignedAgentId, user.id))
          .orderBy(desc(leads.lastActivityAt));

  const allUsers = await db.select().from(users);
  const allVisits = await db.select().from(siteVisits).orderBy(desc(siteVisits.createdAt));
  const allActivities = await db.select().from(leadActivities).orderBy(desc(leadActivities.createdAt));

  const propMap = new Map(allProps.map((p) => [p.id, p]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  const hydratedProps = allProps.map((p) => ({
    ...p,
    media: allMedia.filter((m) => m.propertyId === p.id),
  }));

  const hydratedLeads = allLeads.map((l) => {
    const p = l.propertyId ? propMap.get(l.propertyId) : null;
    const a = l.assignedAgentId ? userMap.get(l.assignedAgentId) : null;
    return {
      ...l,
      stage: l.stage as
        | "new_lead"
        | "contacted"
        | "site_visit_scheduled"
        | "site_visit_done"
        | "negotiation"
        | "closed_won"
        | "closed_lost",
      propertyTitle: p?.title ?? "General Inquiry",
      propertySlug: p?.slug ?? null,
      propertyLocality: p?.locality ?? "Hyderabad",
      agentName: a?.name ?? "Unassigned",
      siteVisits: allVisits.filter((v) => v.leadId === l.id),
      activities: allActivities.filter((act) => act.leadId === l.id),
    };
  });

  const salesAgents = allUsers
    .filter((u) => u.role === "sales_agent" && u.isActive)
    .map((u) => ({ id: u.id, name: u.name, phone: u.phone }));

  return (
    <UnifiedPortalClient
      user={user}
      initialLeads={hydratedLeads}
      initialProperties={hydratedProps}
      initialUnits={allUnits}
      salesAgents={salesAgents}
      initialTab={initialTab}
    />
  );
}
