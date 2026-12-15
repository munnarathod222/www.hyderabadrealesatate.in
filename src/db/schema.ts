import {
  pgTable,
  uuid,
  text,
  boolean,
  bigint,
  integer,
  numeric,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";

export interface CommuteHub {
  hub: string;
  mins: number;
  km: number;
}

export interface VastuZoneItem {
  id: string;
  direction: string;
  label: string;
  subtitle: string;
  theme: "blue" | "emerald" | "amber" | "orange" | "slate" | "rose";
}

export interface CadRoom {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  theme: "blue" | "emerald" | "amber" | "orange" | "slate" | "rose";
}

export interface CadWall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface CadSymbol {
  id: string;
  x: number;
  y: number;
  kind: "door" | "window" | "entry";
  rotation: number;
}

export interface CadDrawing {
  rooms: CadRoom[];
  walls: CadWall[];
  symbols: CadSymbol[];
}

export interface VastuDetails {
  score?: number;
  compassBearing?: number;
  mainEntrance?: string;
  kitchenZone?: string;
  masterSuite?: string;
  notes?: string;
  hallsCount?: number;
  otherRooms?: string[];
  sqYards?: number;
  ratePerSqYard?: number;
  zones?: VastuZoneItem[];
  cadDrawing?: CadDrawing;
}

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone"),
  role: text("role").notNull().default("buyer"),
  passwordHash: text("password_hash").notNull(),
  avatarUrl: text("avatar_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const properties = pgTable("properties", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  developerName: text("developer_name").notNull(),
  propertyType: text("property_type").notNull(),
  locality: text("locality").notNull(),
  city: text("city").notNull().default("Hyderabad"),
  address: text("address").notNull(),
  possessionStatus: text("possession_status").notNull(),
  possessionDate: text("possession_date").notNull(),
  reraId: text("rera_id").notNull(),
  reraVerified: boolean("rera_verified").notNull().default(true),
  basePrice: bigint("base_price", { mode: "number" }).notNull(),
  pricePerSqft: integer("price_per_sqft").notNull(),
  carpetAreaSqft: integer("carpet_area_sqft").notNull(),
  superBuiltupSqft: integer("super_builtup_sqft").notNull(),
  loadingPct: numeric("loading_pct", { precision: 5, scale: 2 }).notNull().default("22.0"),
  facing: text("facing").notNull(),
  bhkConfig: text("bhk_config").notNull(),
  bedrooms: integer("bedrooms").notNull().default(3),
  bathrooms: integer("bathrooms").notNull().default(3),
  parkingSlots: integer("parking_slots").notNull().default(2),
  monthlyMaintenance: integer("monthly_maintenance").notNull().default(4500),
  rating: numeric("rating", { precision: 2, scale: 1 }).notNull().default("4.8"),
  reviewCount: integer("review_count").notNull().default(124),
  amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
  highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
  description: text("description").notNull(),
  flashDealTitle: text("flash_deal_title"),
  flashDealExpiresAt: timestamp("flash_deal_expires_at", { withTimezone: true }),
  priceDropAmount: bigint("price_drop_amount", { mode: "number" }).notNull().default(0),
  isTopSeller: boolean("is_top_seller").notNull().default(false),
  viewsToday: integer("views_today").notNull().default(12),
  availableUnitsCount: integer("available_units_count").notNull().default(0),
  totalUnitsCount: integer("total_units_count").notNull().default(0),
  // v2 Telangana Cost Sheet, Commute & Panorama
  jurisdiction: text("jurisdiction").notNull().default("ghmc"),
  hasOc: boolean("has_oc").notNull().default(true),
  govtGuidelineValue: bigint("govt_guideline_value", { mode: "number" }).notNull().default(0),
  carParkingFee: integer("car_parking_fee").notNull().default(400000),
  clubhouseFee: integer("clubhouse_fee").notNull().default(250000),
  corpusFundPerSqft: integer("corpus_fund_per_sqft").notNull().default(75),
  legalCharges: integer("legal_charges").notNull().default(35000),
  commuteHubs: jsonb("commute_hubs").$type<CommuteHub[]>().notNull().default([]),
  panoramaUrl: text("panorama_url"),
  mapsUrl: text("maps_url"),
  vastuDetails: jsonb("vastu_details").$type<VastuDetails>().notNull().default({}),
  assignedAgentId: uuid("assigned_agent_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const propertyMedia = pgTable("property_media", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  mediaType: text("media_type").notNull(),
  url: text("url").notNull(),
  storageKey: text("storage_key"),
  title: text("title").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const leads = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
  assignedAgentId: uuid("assigned_agent_id").references(() => users.id, { onDelete: "set null" }),
  stage: text("stage").notNull().default("new_lead"),
  leadSource: text("lead_source").notNull().default("manual"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  dealValue: bigint("deal_value", { mode: "number" }).notNull().default(0),
  intentScore: integer("intent_score").notNull().default(0),
  isHotLead: boolean("is_hot_lead").notNull().default(false),
  nextFollowupAt: timestamp("next_followup_at", { withTimezone: true }),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const units = pgTable("units", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  towerOrPhase: text("tower_or_phase").notNull(),
  floorOrRow: integer("floor_or_row").notNull(),
  unitNumber: text("unit_number").notNull(),
  unitType: text("unit_type").notNull(),
  carpetAreaSqft: integer("carpet_area_sqft").notNull(),
  superBuiltupSqft: integer("super_builtup_sqft").notNull(),
  facing: text("facing").notNull(),
  price: bigint("price", { mode: "number" }).notNull(),
  status: text("status").notNull().default("available"),
  blockedByLeadId: uuid("blocked_by_lead_id").references(() => leads.id, { onDelete: "set null" }),
  compassBearing: integer("compass_bearing").notNull().default(90),
  vastuScore: integer("vastu_score").notNull().default(92),
  vastuNotes: text("vastu_notes").notNull().default("92% Vastu Compliant: East Entry, South-East Kitchen"),
  vastuDetails: jsonb("vastu_details").$type<VastuDetails>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const siteVisits = pgTable("site_visits", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  visitDate: text("visit_date").notNull(),
  timeSlot: text("time_slot").notNull(),
  visitMode: text("visit_mode").notNull(),
  status: text("status").notNull().default("scheduled"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const leadActivities = pgTable("lead_activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  activityType: text("activity_type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const comparisonCarts = pgTable("comparison_carts", {
  id: uuid("id").primaryKey().defaultRandom(),
  shareCode: text("share_code").notNull().unique(),
  propertyIds: jsonb("property_ids").$type<string[]>().notNull().default([]),
  leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
  viewsCount: integer("views_count").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const otpVerifications = pgTable("otp_verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: text("phone").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const buyerEvents = pgTable("buyer_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id").references(() => leads.id, { onDelete: "cascade" }),
  sessionId: text("session_id").notNull(),
  propertyId: uuid("property_id").references(() => properties.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  points: integer("points").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const priceLocks = pgTable("price_locks", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  certificateCode: text("certificate_code").notNull().unique(),
  lockedPrice: bigint("locked_price", { mode: "number" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  priceDropEligible: boolean("price_drop_eligible").notNull().default(false),
  creditedAmount: bigint("credited_amount", { mode: "number" }).notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quotes = pgTable("quotes", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
  agentId: uuid("agent_id").references(() => users.id, { onDelete: "set null" }),
  basePrice: bigint("base_price", { mode: "number" }).notNull(),
  discountAmount: bigint("discount_amount", { mode: "number" }).notNull().default(0),
  allInclusiveTotal: bigint("all_inclusive_total", { mode: "number" }).notNull(),
  milestones: jsonb("milestones").$type<{ label: string; pct: number; amount: number }[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const commissionPayouts = pgTable("commission_payouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
  dealValue: bigint("deal_value", { mode: "number" }).notNull(),
  grossBrokeragePct: numeric("gross_brokerage_pct", { precision: 5, scale: 2 }).notNull().default("2.00"),
  grossBrokerageAmount: bigint("gross_brokerage_amount", { mode: "number" }).notNull(),
  closingAgentId: uuid("closing_agent_id").references(() => users.id, { onDelete: "set null" }),
  closingAgentPct: numeric("closing_agent_pct", { precision: 5, scale: 2 }).notNull().default("50.00"),
  presalesCallerName: text("presales_caller_name").notNull().default("Pre-Sales Desk"),
  presalesPct: numeric("presales_pct", { precision: 5, scale: 2 }).notNull().default("25.00"),
  channelPartnerName: text("channel_partner_name").notNull().default("Direct / None"),
  channelPartnerPct: numeric("channel_partner_pct", { precision: 5, scale: 2 }).notNull().default("25.00"),
  milestone1Status: text("milestone_1_status").notNull().default("pending"),
  milestone2Status: text("milestone_2_status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const kycDealRooms = pgTable("kyc_deal_rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .unique()
    .references(() => leads.id, { onDelete: "cascade" }),
  propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
  unitId: uuid("unit_id").references(() => units.id, { onDelete: "set null" }),
  tokenAmount: bigint("token_amount", { mode: "number" }).notNull().default(100000),
  tokenPaymentRef: text("token_payment_ref"),
  tokenPaidAt: timestamp("token_paid_at", { withTimezone: true }),
  panNumber: text("pan_number"),
  aadhaarLast4: text("aadhaar_last4"),
  coApplicantName: text("co_applicant_name"),
  coApplicantPan: text("co_applicant_pan"),
  idProofUrl: text("id_proof_url"),
  panDocUrl: text("pan_doc_url"),
  kycStatus: text("kyc_status").notNull().default("locked"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
