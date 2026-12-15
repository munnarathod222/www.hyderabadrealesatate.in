import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { asc, eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leads, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const agents = await db
    .select()
    .from(users)
    .where(eq(users.role, "sales_agent"))
    .orderBy(asc(users.createdAt));

  const allLeads = await db.select().from(leads);

  const result = agents.map((a) => {
    const myLeads = allLeads.filter((l) => l.assignedAgentId === a.id);
    const visits = myLeads.filter((l) =>
      ["site_visit_scheduled", "site_visit_done", "negotiation", "closed_won"].includes(l.stage)
    ).length;
    const won = myLeads.filter((l) => l.stage === "closed_won").length;
    const pipelineValue = myLeads
      .filter((l) => l.stage !== "closed_lost")
      .reduce((sum, l) => sum + Number(l.dealValue || 0), 0);

    return {
      id: a.id,
      name: a.name,
      email: a.email,
      phone: a.phone,
      isActive: a.isActive,
      totalLeads: myLeads.length,
      siteVisits: visits,
      closedWon: won,
      pipelineValue,
      conversionRate: myLeads.length > 0 ? Number(((won / myLeads.length) * 100).toFixed(1)) : 0,
    };
  });

  return NextResponse.json({ agents: result });
}

export async function POST(request: Request) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { name, email, phone, password } = await request.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const [created] = await db
    .insert(users)
    .values({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: phone ? String(phone).trim() : null,
      role: "sales_agent",
      passwordHash,
      isActive: true,
    })
    .returning();

  return NextResponse.json(
    {
      agent: {
        id: created.id,
        name: created.name,
        email: created.email,
        phone: created.phone,
        isActive: created.isActive,
        totalLeads: 0,
        siteVisits: 0,
        closedWon: 0,
        pipelineValue: 0,
        conversionRate: 0,
      },
    },
    { status: 201 }
  );
}
