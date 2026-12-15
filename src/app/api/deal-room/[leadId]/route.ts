import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { kycDealRooms, leadActivities, leads, properties } from "@/db/schema";

export async function GET(
  _request: Request,
  context: { params: Promise<{ leadId: string }> }
) {
  await ensureDbInitialized();
  const { leadId } = await context.params;

  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  let [room] = await db
    .select()
    .from(kycDealRooms)
    .where(eq(kycDealRooms.leadId, leadId));

  if (!room) {
    const [created] = await db
      .insert(kycDealRooms)
      .values({
        leadId,
        propertyId: lead.propertyId,
        tokenAmount: 100000,
        kycStatus: "locked",
      })
      .returning();
    room = created;
  }

  const prop = lead.propertyId
    ? (await db.select().from(properties).where(eq(properties.id, lead.propertyId)))[0]
    : null;

  return NextResponse.json({ room, lead, property: prop });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ leadId: string }> }
) {
  await ensureDbInitialized();
  const { leadId } = await context.params;
  const body = await request.json();

  let [room] = await db
    .select()
    .from(kycDealRooms)
    .where(eq(kycDealRooms.leadId, leadId));

  if (!room) {
    const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
    const [created] = await db
      .insert(kycDealRooms)
      .values({
        leadId,
        propertyId: lead?.propertyId ?? null,
        tokenAmount: 100000,
        kycStatus: "locked",
      })
      .returning();
    room = created;
  }

  if (body.action === "pay_token") {
    const ref = "ESC-" + Math.random().toString(36).substring(2, 9).toUpperCase();
    const [updated] = await db
      .update(kycDealRooms)
      .set({
        tokenPaymentRef: ref,
        tokenPaidAt: new Date(),
        kycStatus: "unlocked",
      })
      .where(eq(kycDealRooms.id, room.id))
      .returning();

    await db.insert(leadActivities).values({
      leadId,
      activityType: "note",
      payload: {
        message: `Online Token Escrow Paid (₹1,00,000 • Ref: ${ref}). KYC Deal Room Unlocked.`,
      },
    });

    return NextResponse.json({ room: updated });
  }

  if (body.action === "submit_kyc") {
    const [updated] = await db
      .update(kycDealRooms)
      .set({
        panNumber: body.panNumber,
        aadhaarLast4: body.aadhaarLast4,
        coApplicantName: body.coApplicantName || null,
        coApplicantPan: body.coApplicantPan || null,
        idProofUrl: body.idProofUrl || null,
        panDocUrl: body.panDocUrl || null,
        kycStatus: "submitted",
      })
      .where(eq(kycDealRooms.id, room.id))
      .returning();

    await db.insert(leadActivities).values({
      leadId,
      activityType: "note",
      payload: {
        message: `Digital KYC Submitted (PAN: ${body.panNumber}). Booking Form & Agreement of Sale ready.`,
      },
    });

    return NextResponse.json({ room: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
