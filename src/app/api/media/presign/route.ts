import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createPresignedUploadUrl } from "@/lib/s3";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { filename, contentType } = await request.json();
  if (!filename) {
    return NextResponse.json({ error: "Filename is required" }, { status: 400 });
  }

  const safeName = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `properties/${Date.now()}-${safeName}`;
  const result = await createPresignedUploadUrl(key, contentType || "application/octet-stream");

  return NextResponse.json({ ...result, key });
}
