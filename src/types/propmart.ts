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

export interface PropertyMediaItem {
  id: string;
  propertyId: string;
  mediaType: string;
  url: string;
  storageKey: string | null;
  title: string;
  sortOrder: number;
}

export interface PropertyItem {
  id: string;
  slug: string;
  title: string;
  developerName: string;
  propertyType: "apartment" | "villa" | "plot" | "commercial" | string;
  locality: string;
  city: string;
  address: string;
  possessionStatus: "ready_to_move" | "under_construction" | "new_launch" | string;
  possessionDate: string;
  reraId: string;
  reraVerified: boolean;
  basePrice: number;
  pricePerSqft: number;
  carpetAreaSqft: number;
  superBuiltupSqft: number;
  loadingPct: string;
  facing: string;
  bhkConfig: string;
  bedrooms: number;
  bathrooms: number;
  parkingSlots: number;
  monthlyMaintenance: number;
  rating: string;
  reviewCount: number;
  amenities: string[];
  highlights: string[];
  description: string;
  flashDealTitle: string | null;
  flashDealExpiresAt: string | Date | null;
  priceDropAmount: number;
  isTopSeller: boolean;
  viewsToday: number;
  availableUnitsCount: number;
  totalUnitsCount: number;
  jurisdiction: string;
  hasOc: boolean;
  govtGuidelineValue: number;
  carParkingFee: number;
  clubhouseFee: number;
  corpusFundPerSqft: number;
  legalCharges: number;
  commuteHubs: CommuteHub[];
  panoramaUrl: string | null;
  mapsUrl?: string | null;
  vastuDetails?: VastuDetails;
  assignedAgentId?: string | null;
  assignedAgent?: { id: string; name: string; phone: string | null } | null;
  media: PropertyMediaItem[];
}

export interface UnitItem {
  id: string;
  propertyId: string;
  towerOrPhase: string;
  floorOrRow: number;
  unitNumber: string;
  unitType: string;
  carpetAreaSqft: number;
  superBuiltupSqft: number;
  facing: string;
  price: number;
  status: "available" | "blocked" | "sold" | string;
  blockedByLeadId: string | null;
  compassBearing: number;
  vastuScore: number;
  vastuNotes: string;
  vastuDetails?: VastuDetails;
  updatedAt: string | Date;
}

export interface LeadActivityItem {
  id: string;
  leadId: string;
  actorId: string | null;
  activityType: string;
  payload: Record<string, unknown>;
  createdAt: string | Date;
}

export interface SiteVisitItem {
  id: string;
  leadId: string;
  propertyId: string;
  visitDate: string;
  timeSlot: string;
  visitMode: string;
  status: string;
  createdAt: string | Date;
}

export interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  propertyId: string | null;
  assignedAgentId: string | null;
  stage:
    | "new_lead"
    | "contacted"
    | "site_visit_scheduled"
    | "site_visit_done"
    | "negotiation"
    | "closed_won"
    | "closed_lost";
  leadSource: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  dealValue: number;
  intentScore: number;
  isHotLead: boolean;
  nextFollowupAt: string | Date | null;
  lastActivityAt: string | Date;
  createdAt: string | Date;
  propertyTitle: string;
  propertySlug: string | null;
  propertyLocality: string;
  agentName: string;
  siteVisits: SiteVisitItem[];
  activities: LeadActivityItem[];
}
