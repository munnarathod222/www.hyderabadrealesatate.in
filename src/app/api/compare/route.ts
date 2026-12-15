import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { comparisonCarts, properties } from "@/db/schema";
import { upsertLeadWithActivity } from "@/lib/lead-engine";

export async function POST(request: Request) {
  await ensureDbInitialized();
  const { propertyIds, phone, name, utmSource, utmMedium, utmCampaign } = await request.json();

  if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
    return NextResponse.json({ error: "Select at least 1 property to compare" }, { status: 400 });
  }

  const shareCode =
    "pm-" + Math.random().toString(36).substring(2, 7).toLowerCase();

  let leadId: string | null = null;
  if (phone && String(phone).trim().length >= 8) {
    const lead = await upsertLeadWithActivity({
      name: name || "WhatsApp Shortlist Buyer",
      phone: String(phone).trim(),
      propertyId: propertyIds[0],
      leadSource: "whatsapp_cart",
      stage: "new_lead",
      utmSource: utmSource || "whatsapp_cart",
      utmMedium,
      utmCampaign,
      activityType: "cart_shared",
      activityPayload: {
        shareCode,
        propertyCount: propertyIds.length,
        message: `Shared shortlist of ${propertyIds.length} properties via WhatsApp (/compare/${shareCode})`,
      },
    });
    leadId = lead.id;
  }

  await db.insert(comparisonCarts).values({
    shareCode,
    propertyIds: propertyIds.slice(0, 4),
    leadId,
  });

  const selectedProps = await db
    .select()
    .from(properties)
    .where(inArray(properties.id, propertyIds.slice(0, 4)));

  return NextResponse.json({
    shareCode,
    compareUrl: `/compare/${shareCode}`,
    properties: selectedProps,
  });
}
