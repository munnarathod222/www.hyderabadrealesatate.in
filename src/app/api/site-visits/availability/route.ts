import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { siteVisits } from "@/db/schema";

export async function GET(request: Request) {
  await ensureDbInitialized();
  const { searchParams } = new URL(request.url);
  const propertyId = searchParams.get("propertyId");
  const visitDate = searchParams.get("visitDate");

  if (!propertyId || !visitDate) {
    return NextResponse.json({ bookedSlots: [] });
  }

  const rows = await db
    .select()
    .from(siteVisits)
    .where(
      and(
        eq(siteVisits.propertyId, propertyId),
        eq(siteVisits.visitDate, visitDate),
        ne(siteVisits.status, "cancelled")
      )
    );

  return NextResponse.json({
    bookedSlots: rows.map((r) => r.timeSlot),
  });
}
