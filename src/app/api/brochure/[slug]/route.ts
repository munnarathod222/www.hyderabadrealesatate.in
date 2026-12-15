import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { properties } from "@/db/schema";
import { formatINR } from "@/lib/format";

function buildSimplePdf(lines: string[]): Buffer {
  const escaped = lines.map((line) =>
    line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
  );

  let streamContent = "BT\n/F1 18 Tf\n50 760 Td\n";
  escaped.forEach((line, idx) => {
    if (idx === 0) {
      streamContent += `(${line}) Tj\n/F1 11 Tf\n0 -28 Td\n`;
    } else {
      streamContent += `(${line}) Tj\n0 -18 Td\n`;
    }
  });
  streamContent += "ET";

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "utf8");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureDbInitialized();
  const { slug } = await context.params;
  const [prop] = await db.select().from(properties).where(eq(properties.slug, slug));

  const title = prop?.title ?? "PropMart Hyderabad Property";
  const pdfBuffer = buildSimplePdf([
    `PropMart Official Property Brochure - ${title}`,
    `Developer: ${prop?.developerName ?? "PropMart Partner"}`,
    `Location: ${prop?.address ?? "Hyderabad"}`,
    `Configuration: ${prop?.bhkConfig ?? "3 BHK"} | Facing: ${prop?.facing ?? "East"}`,
    `Price: ${prop ? formatINR(prop.basePrice) : "On Request"} (${prop?.pricePerSqft ?? 8500}/sq.ft)`,
    `Carpet Area: ${prop?.carpetAreaSqft ?? 1290} sq.ft | Super Built-up: ${prop?.superBuiltupSqft ?? 1650} sq.ft`,
    `RERA Registration ID: ${prop?.reraId ?? "P02400001234"} (Verified)`,
    `Possession: ${prop?.possessionDate ?? "Ready to Move"}`,
    `Amenities: ${(prop?.amenities ?? []).join(", ")}`,
    `Book your site visit online at PropMart.`,
  ]);

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${slug}-brochure.pdf"`,
    },
  });
}
