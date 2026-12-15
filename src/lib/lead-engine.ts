import { eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { leads, leadActivities, properties, users } from "@/db/schema";

export interface CaptureLeadInput {
  name: string;
  phone: string;
  email?: string | null;
  propertyId?: string | null;
  assignedAgentId?: string | null;
  dealValue?: number | null;
  nextFollowupAt?: string | null;
  leadSource: "site_visit" | "brochure_otp" | "callback" | "whatsapp_cart" | "manual";
  stage?:
    | "new_lead"
    | "contacted"
    | "site_visit_scheduled"
    | "site_visit_done"
    | "negotiation"
    | "closed_won"
    | "closed_lost";
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  activityType:
    | "stage_change"
    | "note"
    | "slot_booked"
    | "brochure_unlocked"
    | "whatsapp_sent"
    | "unit_blocked"
    | "cart_shared"
    | "callback_requested";
  activityPayload?: Record<string, unknown>;
  actorId?: string | null;
}

export async function upsertLeadWithActivity(input: CaptureLeadInput) {
  const cleanPhone = input.phone.trim();

  // Pick a sales agent if creating a new lead
  const agents = await db
    .select()
    .from(users)
    .where(eq(users.role, "sales_agent"))
    .orderBy(asc(users.createdAt));

  let dealValue = 0;
  let propertyTitle = "";
  let propertyAgentId: string | null = null;
  if (input.propertyId) {
    const [prop] = await db
      .select()
      .from(properties)
      .where(eq(properties.id, input.propertyId));
    if (prop) {
      dealValue = prop.basePrice;
      propertyTitle = prop.title;
      propertyAgentId = prop.assignedAgentId ?? null;
    }
  }

  const existing = await db.select().from(leads).where(eq(leads.phone, cleanPhone));
  let leadRecord = existing[0];

  if (!leadRecord) {
    const fallbackAgent = agents.length > 0 ? agents[Math.floor(Math.random() * agents.length)] : null;
    const assignedAgentId =
      input.assignedAgentId !== undefined
        ? input.assignedAgentId
        : propertyAgentId ?? fallbackAgent?.id ?? null;
    const finalDealValue = input.dealValue ?? dealValue;
    const [inserted] = await db
      .insert(leads)
      .values({
        name: input.name.trim() || "Prospective Buyer",
        phone: cleanPhone,
        email: input.email ?? null,
        propertyId: input.propertyId ?? null,
        assignedAgentId,
        stage: input.stage ?? "new_lead",
        leadSource: input.leadSource,
        utmSource: input.utmSource ?? null,
        utmMedium: input.utmMedium ?? null,
        utmCampaign: input.utmCampaign ?? null,
        dealValue: finalDealValue,
        nextFollowupAt: input.nextFollowupAt
          ? new Date(input.nextFollowupAt)
          : new Date(Date.now() + 4 * 3600 * 1000),
      })
      .returning();
    leadRecord = inserted;
  } else {
    const updates: Record<string, unknown> = {
      lastActivityAt: new Date(),
    };
    if (input.stage) updates.stage = input.stage;
    if (input.propertyId) updates.propertyId = input.propertyId;
    if (propertyAgentId) updates.assignedAgentId = propertyAgentId;
    if (dealValue > 0) updates.dealValue = dealValue;
    if (input.leadSource === "callback") updates.leadSource = "callback";

    const [updated] = await db
      .update(leads)
      .set(updates)
      .where(eq(leads.id, leadRecord.id))
      .returning();
    leadRecord = updated;
  }

  await db.insert(leadActivities).values({
    leadId: leadRecord.id,
    actorId: input.actorId ?? null,
    activityType: input.activityType,
    payload: {
      propertyTitle,
      ...(input.activityPayload ?? {}),
    },
  });

  return leadRecord;
}
