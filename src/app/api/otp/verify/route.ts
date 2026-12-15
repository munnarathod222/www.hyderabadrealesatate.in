import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { otpVerifications, properties } from "@/db/schema";
import { upsertLeadWithActivity } from "@/lib/lead-engine";

export async function POST(request: Request) {
  await ensureDbInitialized();
  const { phone, code, name, propertyId, utmSource, utmMedium, utmCampaign } = await request.json();

  if (!phone || !code || !propertyId) {
    return NextResponse.json({ error: "Phone, OTP code, and propertyId are required" }, { status: 400 });
  }

  const records = await db
    .select()
    .from(otpVerifications)
    .where(eq(otpVerifications.phone, String(phone).trim()))
    .orderBy(desc(otpVerifications.createdAt));

  const latest = records[0];
  if (!latest || new Date(latest.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "OTP expired. Please request a new code." }, { status: 400 });
  }

  const isValid = await bcrypt.compare(String(code).trim(), latest.codeHash);
  if (!isValid) {
    return NextResponse.json({ error: "Invalid OTP code" }, { status: 400 });
  }

  await db
    .update(otpVerifications)
    .set({ verified: true })
    .where(eq(otpVerifications.id, latest.id));

  await upsertLeadWithActivity({
    name: name || "Brochure Downloader",
    phone: String(phone).trim(),
    propertyId,
    leadSource: "brochure_otp",
    stage: "new_lead",
    utmSource,
    utmMedium,
    utmCampaign,
    activityType: "brochure_unlocked",
    activityPayload: {
      message: "Verified phone via OTP and downloaded official PDF brochure",
    },
  });

  const [prop] = await db.select().from(properties).where(eq(properties.id, propertyId));
  return NextResponse.json({
    verified: true,
    brochureUrl: prop ? `/api/brochure/${prop.slug}` : "/api/brochure/sample",
  });
}
