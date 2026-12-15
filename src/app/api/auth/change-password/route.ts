import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(request: Request) {
  await ensureDbInitialized();
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { currentPassword, newPassword } = await request.json();
  if (!currentPassword || !newPassword || String(newPassword).length < 4) {
    return NextResponse.json(
      { error: "Current password and a new password (min 4 chars) are required" },
      { status: 400 }
    );
  }

  const [dbUser] = await db.select().from(users).where(eq(users.id, sessionUser.id));
  if (!dbUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const valid = await bcrypt.compare(String(currentPassword), dbUser.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }

  const newHash = await bcrypt.hash(String(newPassword), 10);
  await db.update(users).set({ passwordHash: newHash }).where(eq(users.id, dbUser.id));

  return NextResponse.json({ ok: true });
}
