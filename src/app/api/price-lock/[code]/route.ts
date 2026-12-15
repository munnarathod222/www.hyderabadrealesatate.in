import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leads, priceLocks, properties } from "@/db/schema";
import { formatINR } from "@/lib/format";
import { buildSimplePdf } from "@/lib/pdf-builder";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  await ensureDbInitialized();
  const { code } = await context.params;

  const [lock] = await db
    .select()
    .from(priceLocks)
    .where(eq(priceLocks.certificateCode, code));

  if (!lock) {
    return new Response("Price Lock Certificate not found", { status: 404 });
  }

  const [prop] = await db.select().from(properties).where(eq(properties.id, lock.propertyId));
  const [lead] = await db.select().from(leads).where(eq(leads.id, lock.leadId));

  const pdfBuffer = buildSimplePdf([
    "PROPMART 14-DAY PRICE LOCK & 30-DAY PROTECTION CERTIFICATE",
    `Certificate Code: ${lock.certificateCode}`,
    `Issued To: ${lead?.name ?? "Valued Buyer"} (${lead?.phone ?? ""})`,
    `Property: ${prop?.title ?? "Hyderabad Property"}`,
    `RERA ID: ${prop?.reraId ?? "Verified"}`,
    `Locked Base Price: ${formatINR(lock.lockedPrice)}`,
    `Valid Until: ${new Date(lock.expiresAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}`,
    `30-Day Price-Drop Protection: ${lock.priceDropEligible ? `ACTIVE CREDIT ${formatINR(lock.creditedAmount)}` : "Active (Auto-Credit if price drops)"}`,
    "Guaranteed by PropMart Verified Partner Network.",
  ]);

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="price-lock-${code}.pdf"`,
    },
  });
}
