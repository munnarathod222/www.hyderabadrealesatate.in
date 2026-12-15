import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, leads } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function POST(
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

  const [activity] = await db
    .insert(leadActivities)
    .values({
      leadId: id,
      actorId: user.id,
      activityType: body.activityType || "note",
      payload: {
        message: body.message,
        actorName: user.name,
        ...(body.payload || {}),
      },
    })
    .returning();

  await db
    .update(leads)
    .set({
      lastActivityAt: new Date(),
      ...(body.nextFollowupAt ? { nextFollowupAt: new Date(body.nextFollowupAt) } : {}),
    })
    .where(eq(leads.id, id));

  return NextResponse.json({ activity }, { status: 201 });
}
