import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, leads, siteVisits } from "@/db/schema";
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
  const body = (await request.json()) as {
    status?: "scheduled" | "completed" | "cancelled";
    visitDate?: string;
    timeSlot?: string;
    visitMode?: "in_person" | "cab_pickup" | "video_tour";
  };

  const [existing] = await db.select().from(siteVisits).where(eq(siteVisits.id, id));
  if (!existing) {
    return NextResponse.json({ error: "Site visit not found" }, { status: 404 });
  }

  const nextDate = body.visitDate ?? existing.visitDate;
  const nextSlot = body.timeSlot ?? existing.timeSlot;
  const nextStatus = body.status ?? existing.status;

  // Prevent double-booking when rescheduling an active visit
  if (
    nextStatus !== "cancelled" &&
    (nextDate !== existing.visitDate || nextSlot !== existing.timeSlot)
  ) {
    const conflicts = await db
      .select()
      .from(siteVisits)
      .where(
        and(
          eq(siteVisits.propertyId, existing.propertyId),
          eq(siteVisits.visitDate, nextDate),
          eq(siteVisits.timeSlot, nextSlot),
          ne(siteVisits.status, "cancelled"),
          ne(siteVisits.id, id)
        )
      );
    if (conflicts.length > 0) {
      return NextResponse.json(
        { error: "Selected date & time slot is already booked by another client." },
        { status: 409 }
      );
    }
  }

  const [updated] = await db
    .update(siteVisits)
    .set({
      visitDate: nextDate,
      timeSlot: nextSlot,
      visitMode: body.visitMode ?? existing.visitMode,
      status: nextStatus,
    })
    .where(eq(siteVisits.id, id))
    .returning();

  if (nextStatus === "completed") {
    await db
      .update(leads)
      .set({ stage: "site_visit_done", lastActivityAt: new Date() })
      .where(eq(leads.id, updated.leadId));
  }

  await db.insert(leadActivities).values({
    leadId: updated.leadId,
    actorId: user.id,
    activityType: "note",
    payload: {
      message: `Site visit updated: ${updated.visitDate} • ${updated.timeSlot} (${updated.status.toUpperCase()})`,
      actorName: user.name,
    },
  });

  return NextResponse.json({ siteVisit: updated });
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
  const [deleted] = await db.delete(siteVisits).where(eq(siteVisits.id, id)).returning();
  if (!deleted) {
    return NextResponse.json({ error: "Site visit not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id: deleted.id });
}
