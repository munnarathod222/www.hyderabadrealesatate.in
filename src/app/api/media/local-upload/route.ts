import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "Missing key" }, { status: 400 });
  }

  const normalizedKey = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const destPath = path.join(process.cwd(), "public", "uploads", normalizedKey);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });

  const buffer = Buffer.from(await request.arrayBuffer());
  fs.writeFileSync(destPath, buffer);

  return NextResponse.json({ ok: true, publicUrl: `/uploads/${normalizedKey.replace(/\\/g, "/")}` });
}
