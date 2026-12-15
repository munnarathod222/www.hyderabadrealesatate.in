import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { commissionPayouts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json();

  const [updated] = await db
    .update(commissionPayouts)
    .set({
      ...(body.milestone1Status ? { milestone1Status: body.milestone1Status } : {}),
      ...(body.milestone2Status ? { milestone2Status: body.milestone2Status } : {}),
    })
    .where(eq(commissionPayouts.id, id))
    .returning();

  return NextResponse.json({ payout: updated });
}
