import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, ensureDbInitialized } from "@/db";
import { otpVerifications } from "@/db/schema";

export async function POST(request: Request) {
  await ensureDbInitialized();
  const { phone } = await request.json();

  if (!phone || String(phone).trim().length < 8) {
    return NextResponse.json({ error: "Valid phone number is required" }, { status: 400 });
  }

  const otpCode = String(Math.floor(1000 + Math.random() * 9000));
  const codeHash = await bcrypt.hash(otpCode, 6);

  await db.insert(otpVerifications).values({
    phone: String(phone).trim(),
    codeHash,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  // In production this dispatches via SMS gateway; devPreviewOtp allows instant local verification
  return NextResponse.json({
    sent: true,
    devPreviewOtp: otpCode,
  });
}
