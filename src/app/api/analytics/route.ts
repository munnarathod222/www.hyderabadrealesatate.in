import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { comparisonCarts, leads, properties, siteVisits, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allLeads = await db.select().from(leads);
  const allProps = await db.select().from(properties).orderBy(desc(properties.viewsToday));
  const allVisits = await db.select().from(siteVisits);
  const allAgents = await db.select().from(users);
  const allCarts = await db.select().from(comparisonCarts);

  const activeLeads = allLeads.filter((l) => l.stage !== "closed_lost");
  const wonLeads = allLeads.filter((l) => l.stage === "closed_won");
  const totalPipelineValue = activeLeads.reduce((sum, l) => sum + Number(l.dealValue || 0), 0);
  const closedWonValue = wonLeads.reduce((sum, l) => sum + Number(l.dealValue || 0), 0);
  const conversionRate =
    allLeads.length > 0 ? Number(((wonLeads.length / allLeads.length) * 100).toFixed(1)) : 0;

  // Attribution by source / UTM
  const sourceMap = new Map<string, { source: string; leads: number; revenue: number }>();
  for (const l of allLeads) {
    const src = l.utmSource || l.leadSource || "direct";
    const cur = sourceMap.get(src) ?? { source: src, leads: 0, revenue: 0 };
    cur.leads += 1;
    cur.revenue += Number(l.dealValue || 0);
    sourceMap.set(src, cur);
  }

  // Agent performance
  const agentStats = allAgents
    .filter((a) => a.role === "sales_agent")
    .map((agent) => {
      const myLeads = allLeads.filter((l) => l.assignedAgentId === agent.id);
      const myVisits = myLeads.filter((l) =>
        ["site_visit_scheduled", "site_visit_done", "negotiation", "closed_won"].includes(l.stage)
      );
      const myWon = myLeads.filter((l) => l.stage === "closed_won");
      return {
        id: agent.id,
        name: agent.name,
        totalLeads: myLeads.length,
        siteVisits: myVisits.length,
        closedWon: myWon.length,
        conversionRate:
          myLeads.length > 0 ? Number(((myWon.length / myLeads.length) * 100).toFixed(1)) : 0,
      };
    });

  // Comparison counts per property
  const compareCounts = new Map<string, number>();
  for (const c of allCarts) {
    for (const pid of c.propertyIds) {
      compareCounts.set(pid, (compareCounts.get(pid) ?? 0) + 1);
    }
  }

  const topProperties = allProps.slice(0, 6).map((p) => ({
    id: p.id,
    title: p.title,
    locality: p.locality,
    viewsToday: p.viewsToday,
    comparedCount: compareCounts.get(p.id) ?? 0,
    availableUnits: p.availableUnitsCount,
  }));

  return NextResponse.json({
    kpis: {
      activeLeads: activeLeads.length,
      siteVisitsThisWeek: allVisits.length,
      totalPipelineValue,
      closedWonValue,
      conversionRate,
    },
    bySource: Array.from(sourceMap.values()),
    agentStats,
    topProperties,
  });
}
