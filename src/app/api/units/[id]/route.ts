import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leadActivities, properties, units } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "sales_agent")) {
    return NextResponse.json({ error: "Agent or Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const { status, blockedByLeadId } = body as {
    status: "available" | "blocked" | "sold";
    blockedByLeadId?: string | null;
  };

  if (!["available", "blocked", "sold"].includes(status)) {
    return NextResponse.json({ error: "Invalid unit status" }, { status: 400 });
  }

  const [updatedUnit] = await db
    .update(units)
    .set({
      status,
      blockedByLeadId: status === "blocked" ? blockedByLeadId ?? null : null,
      updatedAt: new Date(),
    })
    .where(eq(units.id, id))
    .returning();

  if (!updatedUnit) {
    return NextResponse.json({ error: "Unit not found" }, { status: 404 });
  }

  // Log activity if linked to a lead
  if (blockedByLeadId) {
    await db.insert(leadActivities).values({
      leadId: blockedByLeadId,
      actorId: user.id,
      activityType: "unit_blocked",
      payload: {
        unitNumber: updatedUnit.unitNumber,
        tower: updatedUnit.towerOrPhase,
        status,
        actorName: user.name,
      },
    });
  }

  // Fetch recalculated parent property (updated automatically by PostgreSQL trigger)
  const [parentProp] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, updatedUnit.propertyId));

  return NextResponse.json({
    unit: updatedUnit,
    property: parentProp,
  });
}
