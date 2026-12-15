import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { kycDealRooms, leads, properties } from "@/db/schema";
import { formatINR } from "@/lib/format";
import { buildSimplePdf } from "@/lib/pdf-builder";

export async function GET(
  request: Request,
  context: { params: Promise<{ leadId: string }> }
) {
  await ensureDbInitialized();
  const { leadId } = await context.params;
  const { searchParams } = new URL(request.url);
  const docType = searchParams.get("type") === "agreement" ? "agreement" : "booking";

  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId));
  const [room] = await db.select().from(kycDealRooms).where(eq(kycDealRooms.leadId, leadId));
  const prop = lead?.propertyId
    ? (await db.select().from(properties).where(eq(properties.id, lead.propertyId)))[0]
    : null;

  const title =
    docType === "agreement"
      ? "DRAFT AGREEMENT OF SALE (TELANGANA RERA FORMAT)"
      : "PROPMART OFFICIAL DRAFT BOOKING FORM";

  const pdfBuffer = buildSimplePdf([
    title,
    `Lead / Deal ID: ${leadId}`,
    `Primary Applicant: ${lead?.name ?? "Applicant"} | Phone: ${lead?.phone ?? ""}`,
    `PAN: ${room?.panNumber ?? "Pending"} | Aadhaar (Last 4): XXXX-XXXX-${room?.aadhaarLast4 ?? "0000"}`,
    `Co-Applicant: ${room?.coApplicantName ?? "None"} (${room?.coApplicantPan ?? "N/A"})`,
    `Property: ${prop?.title ?? "Hyderabad Property"} | RERA: ${prop?.reraId ?? ""}`,
    `Developer: ${prop?.developerName ?? "PropMart Partner"}`,
    `Agreement Value: ${prop ? formatINR(prop.basePrice) : formatINR(lead?.dealValue ?? 0)}`,
    `Token Escrow Paid: ${formatINR(room?.tokenAmount ?? 100000)} (Ref: ${room?.tokenPaymentRef ?? "Pending"})`,
    `Jurisdiction: ${prop?.jurisdiction === "gram_panchayat" ? "Gram Panchayat" : "GHMC / Municipal"}`,
    "This is an auto-populated digital draft generated from the PropMart KYC Vault.",
  ]);

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${docType}-${leadId.slice(0, 8)}.pdf"`,
    },
  });
}
