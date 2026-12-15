import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, leads } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();

  const [existing] = await db.select().from(leads).where(eq(leads.id, id));
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  if (user.role === "sales_agent" && existing.assignedAgentId !== user.id) {
    return NextResponse.json({ error: "Forbidden: Lead assigned to another agent" }, { status: 403 });
  }

  const updates: Record<string, unknown> = {
    lastActivityAt: new Date(),
  };

  if (body.stage && body.stage !== existing.stage) {
    updates.stage = body.stage;
    await db.insert(leadActivities).values({
      leadId: id,
      actorId: user.id,
      activityType: "stage_change",
      payload: {
        from: existing.stage,
        to: body.stage,
        actorName: user.name,
      },
    });
  }

  if (body.nextFollowupAt !== undefined) {
    updates.nextFollowupAt = body.nextFollowupAt ? new Date(body.nextFollowupAt) : null;
  }

  if (body.assignedAgentId && user.role === "super_admin") {
    updates.assignedAgentId = body.assignedAgentId;
  }

  const [updated] = await db.update(leads).set(updates).where(eq(leads.id, id)).returning();
  return NextResponse.json({ lead: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [existing] = await db.select().from(leads).where(eq(leads.id, id));
  if (!existing) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  if (user.role === "sales_agent" && existing.assignedAgentId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.delete(leads).where(eq(leads.id, id));
  return NextResponse.json({ ok: true, id });
}
