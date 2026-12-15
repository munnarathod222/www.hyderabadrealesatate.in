import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import { db } from "./index";
import {
  users,
  properties,
  propertyMedia,
  units,
  leads,
  siteVisits,
  leadActivities,
  comparisonCarts,
} from "./schema";

export async function seedDatabaseIfEmpty(): Promise<boolean> {
  const existing = await db.select({ value: count() }).from(properties);
  if ((existing[0]?.value ?? 0) > 0) {
    return false;
  }

  const passwordHash = await bcrypt.hash("admin123", 10);

  // 1. Seed Default Super Admin (admin / admin123)
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        email: "admin",
        name: "Admin",
        phone: "+91 98490 00000",
        role: "super_admin",
        passwordHash,
      },
    ])
    .returning();

  const suresh = insertedUsers[0];
  const ananya = insertedUsers[0];

  const now = Date.now();
  const hoursFromNow = (h: number) => new Date(now + h * 3600 * 1000);

  // 2. Seed 10 Realistic Hyderabad Properties
  const propertySeeds = [
    {
      slug: "prestige-high-fields-gachibowli",
      title: "Prestige High Fields, Gachibowli",
      developerName: "Prestige Group",
      propertyType: "apartment",
      locality: "Gachibowli",
      address: "Financial District Road, Nanakramguda, Gachibowli, Hyderabad 500032",
      possessionStatus: "ready_to_move",
      possessionDate: "Ready to Move",
      reraId: "P02400001234",
      reraVerified: true,
      basePrice: 14800000,
      pricePerSqft: 8970,
      carpetAreaSqft: 1290,
      superBuiltupSqft: 1650,
      loadingPct: "21.80",
      facing: "East",
      bhkConfig: "3 BHK Luxury Apartment",
      bedrooms: 3,
      bathrooms: 3,
      parkingSlots: 2,
      monthlyMaintenance: 5200,
      rating: "4.8",
      reviewCount: 124,
      amenities: ["Clubhouse", "Swimming Pool", "Power Backup", "EV Charging", "Gated Security", "Tennis Court"],
      highlights: [
        "14th Floor High-Rise Panoramic Views",
        "Zero Floor Rise + Free Covered Parking",
        "5 mins from Microsoft & Amazon Campus",
      ],
      description:
        "Hyderabad's premier Disney-themed luxury gated community in Gachibowli offering spacious 3 BHK residences with world-class clubhouse, Olympic pool, and immediate occupancy.",
      flashDealTitle: "Developer Flash Offer: Zero Floor Rise + Free Parking Slot",
      flashDealExpiresAt: hoursFromNow(4.35),
      priceDropAmount: 0,
      isTopSeller: true,
      viewsToday: 18,
      images: [
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "blocked", "available", "blocked", "available", "sold",
        "blocked", "blocked", "blocked", "available", "sold",
        "blocked", "blocked", "blocked", "available", "sold",
        "blocked", "blocked", "blocked", "blocked", "sold",
      ],
      tower: "Tower A",
    },
    {
      slug: "aura-green-meadows-kokapet",
      title: "Aura Green Meadows, Kokapet",
      developerName: "Aura Infra",
      propertyType: "villa",
      locality: "Kokapet",
      address: "Neopolis Layout, Kokapet, Hyderabad 500075",
      possessionStatus: "ready_to_move",
      possessionDate: "Ready to Move",
      reraId: "P02400002198",
      reraVerified: true,
      basePrice: 38500000,
      pricePerSqft: 12031,
      carpetAreaSqft: 2680,
      superBuiltupSqft: 3200,
      loadingPct: "16.25",
      facing: "East",
      bhkConfig: "4 BHK Luxury Villa",
      bedrooms: 4,
      bathrooms: 4,
      parkingSlots: 2,
      monthlyMaintenance: 8500,
      rating: "4.9",
      reviewCount: 86,
      amenities: ["Clubhouse", "Swimming Pool", "Power Backup", "EV Charging", "Gated Security"],
      highlights: [
        "Private Landscaped Lawn & Home Theatre",
        "Only 2 Corner Villas Remaining",
        "Direct Access to ORR Exit 1",
      ],
      description:
        "Ultra-luxury triplex villas in Kokapet Neopolis featuring private plunge pools, double-height living rooms, and 24/7 biometric gated security.",
      flashDealTitle: null,
      flashDealExpiresAt: null,
      priceDropAmount: 450000,
      isTopSeller: true,
      viewsToday: 24,
      images: [
        "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "sold", "sold", "blocked",
        "available", "sold", "sold", "sold",
      ],
      tower: "Phase 1 Villas",
    },
    {
      slug: "vasavi-urban-heights-miyapur",
      title: "Vasavi Urban Heights, Miyapur",
      developerName: "Vasavi Group",
      propertyType: "apartment",
      locality: "Miyapur",
      address: "Bachupally-Miyapur Main Road, Hyderabad 500049",
      possessionStatus: "new_launch",
      possessionDate: "Dec 2027",
      reraId: "P02200003812",
      reraVerified: true,
      basePrice: 8400000,
      pricePerSqft: 7500,
      carpetAreaSqft: 890,
      superBuiltupSqft: 1120,
      loadingPct: "20.54",
      facing: "North",
      bhkConfig: "2 BHK Modern Flat",
      bedrooms: 2,
      bathrooms: 2,
      parkingSlots: 1,
      monthlyMaintenance: 3200,
      rating: "4.6",
      reviewCount: 64,
      amenities: ["Clubhouse", "Power Backup", "EV Charging", "Gated Security"],
      highlights: [
        "New Launch • Free Modular Kitchen Offer",
        "1.2 km from Miyapur Metro Station",
        "100% Vaastu Compliant Corner Flats",
      ],
      description:
        "Smart-sized 2 BHK urban apartments near Miyapur Metro with rooftop sky lounge, EV bays, and no-EMI-till-possession payment plans.",
      flashDealTitle: "New Launch • Free Modular Kitchen Offer",
      flashDealExpiresAt: hoursFromNow(18),
      priceDropAmount: 0,
      isTopSeller: false,
      viewsToday: 31,
      images: [
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "available", "available", "blocked",
        "available", "available", "sold", "available",
        "available", "blocked", "available", "sold",
      ],
      tower: "Tower B",
    },
    {
      slug: "my-home-bhooja-hitec-city",
      title: "My Home Bhooja, HITEC City",
      developerName: "My Home Constructions",
      propertyType: "apartment",
      locality: "HITEC City",
      address: "Raidurgam, Knowledge City, HITEC City, Hyderabad 500081",
      possessionStatus: "ready_to_move",
      possessionDate: "Ready to Move",
      reraId: "P02400000412",
      reraVerified: true,
      basePrice: 34500000,
      pricePerSqft: 13269,
      carpetAreaSqft: 2050,
      superBuiltupSqft: 2600,
      loadingPct: "21.15",
      facing: "North-East",
      bhkConfig: "3 BHK Sky Residence",
      bedrooms: 3,
      bathrooms: 3,
      parkingSlots: 2,
      monthlyMaintenance: 9800,
      rating: "4.9",
      reviewCount: 215,
      amenities: ["Clubhouse", "Swimming Pool", "Power Backup", "EV Charging", "Gated Security"],
      highlights: [
        "Iconic 36-Storey Skyscraper Community",
        "Walkable to Raidurg Metro & Mindspace",
        "Private Elevator Lobby per Residence",
      ],
      description:
        "Hyderabad's benchmark ultra-luxury gated community at Knowledge City with 80% open greens, 100,000 sq.ft clubhouse, and unmatched resale demand.",
      flashDealTitle: null,
      flashDealExpiresAt: null,
      priceDropAmount: 0,
      isTopSeller: true,
      viewsToday: 42,
      images: [
        "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "sold", "sold", "available", "blocked",
        "sold", "available", "sold", "sold",
      ],
      tower: "Block C",
    },
    {
      slug: "aparna-zenon-financial-district",
      title: "Aparna Zenon, Financial District",
      developerName: "Aparna Constructions",
      propertyType: "apartment",
      locality: "Financial District",
      address: "Puppalaguda, Financial District, Hyderabad 500089",
      possessionStatus: "under_construction",
      possessionDate: "Jun 2026",
      reraId: "P02400003721",
      reraVerified: true,
      basePrice: 16200000,
      pricePerSqft: 8804,
      carpetAreaSqft: 1440,
      superBuiltupSqft: 1840,
      loadingPct: "21.74",
      facing: "East",
      bhkConfig: "3 BHK Smart Home",
      bedrooms: 3,
      bathrooms: 3,
      parkingSlots: 2,
      monthlyMaintenance: 4800,
      rating: "4.7",
      reviewCount: 93,
      amenities: ["Clubhouse", "Swimming Pool", "Power Backup", "EV Charging", "Gated Security"],
      highlights: [
        "Price Dropped by ₹3.5L for December",
        "Home Automation & Digital Door Locks",
        "10 mins from Wipro Circle & ISB",
      ],
      description:
        "Next-gen smart gated community in Puppalaguda featuring Mivan construction, co-working lounge, and panoramic Khajaguda hill views.",
      flashDealTitle: "Limited Inventory • Free Interior Voucher ₹2.5L",
      flashDealExpiresAt: hoursFromNow(9.5),
      priceDropAmount: 350000,
      isTopSeller: false,
      viewsToday: 19,
      images: [
        "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600607687644-c7171b42498b?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "available", "blocked", "sold",
        "available", "blocked", "available", "sold",
        "available", "available", "sold", "sold",
      ],
      tower: "Tower 4",
    },
    {
      slug: "jayabheri-peak-villas-jubilee-hills",
      title: "Jayabheri The Peak, Jubilee Hills",
      developerName: "Jayabheri Group",
      propertyType: "villa",
      locality: "Jubilee Hills",
      address: "Road No. 45 Extension, Jubilee Hills, Hyderabad 500033",
      possessionStatus: "under_construction",
      possessionDate: "Mar 2027",
      reraId: "P02500001904",
      reraVerified: true,
      basePrice: 72000000,
      pricePerSqft: 16000,
      carpetAreaSqft: 3820,
      superBuiltupSqft: 4500,
      loadingPct: "15.11",
      facing: "North-East",
      bhkConfig: "5 BHK Presidential Villa",
      bedrooms: 5,
      bathrooms: 5,
      parkingSlots: 3,
      monthlyMaintenance: 14000,
      rating: "4.9",
      reviewCount: 41,
      amenities: ["Clubhouse", "Swimming Pool", "Power Backup", "EV Charging", "Gated Security"],
      highlights: [
        "Private Elevator & Infinity Terrace Pool",
        "Ultra-Low Density: 28 Villas in 12 Acres",
        "Concierge & Valet Services Included",
      ],
      description:
        "Bespoke architectural villas in the heart of Jubilee Hills designed for CXOs and industrialists, with imported Italian marble and private lift.",
      flashDealTitle: null,
      flashDealExpiresAt: null,
      priceDropAmount: 0,
      isTopSeller: false,
      viewsToday: 11,
      images: [
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "blocked", "sold", "available",
        "sold", "sold",
      ],
      tower: "Enclave East",
    },
    {
      slug: "vertex-bougainvillea-plots-mokila",
      title: "Vertex Bougainvillea Plots, Mokila",
      developerName: "Vertex Homes",
      propertyType: "plot",
      locality: "Mokila",
      address: "Shankarpally-Mokila Corridor, Hyderabad 501203",
      possessionStatus: "ready_to_move",
      possessionDate: "Ready for Registration",
      reraId: "P02400004410",
      reraVerified: true,
      basePrice: 7800000,
      pricePerSqft: 3250,
      carpetAreaSqft: 2400,
      superBuiltupSqft: 2400,
      loadingPct: "0.00",
      facing: "East",
      bhkConfig: "267 Sq.Yd HMDA Open Plot",
      bedrooms: 0,
      bathrooms: 0,
      parkingSlots: 0,
      monthlyMaintenance: 1800,
      rating: "4.7",
      reviewCount: 78,
      amenities: ["Clubhouse", "Power Backup", "Gated Security"],
      highlights: [
        "HMDA & RERA Approved Clear Title",
        "40ft & 60ft Blacktop Roads + Underground Cabling",
        "15 mins from Neopolis & Kokapet",
      ],
      description:
        "Premium gated villa plots in fast-appreciating Mokila with ready-to-use 18,000 sq.ft clubhouse, avenue plantation, and overhead water tank.",
      flashDealTitle: "Spot Registration Discount: ₹200/sq.ft Off",
      flashDealExpiresAt: hoursFromNow(12),
      priceDropAmount: 250000,
      isTopSeller: true,
      viewsToday: 27,
      images: [
        "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1516156008625-3a9d6067fab5?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "available", "sold", "available",
        "blocked", "available", "sold", "available",
        "available", "sold", "sold", "available",
      ],
      tower: "Sector 1",
    },
    {
      slug: "tmr-terrain-enclave-shamshabad",
      title: "TMR Terrain Enclave, Shamshabad",
      developerName: "TMR Infra",
      propertyType: "plot",
      locality: "Shamshabad",
      address: "RGIA Airport Approach Road, Shamshabad, Hyderabad 501218",
      possessionStatus: "new_launch",
      possessionDate: "Mar 2026",
      reraId: "P02400005590",
      reraVerified: true,
      basePrice: 5400000,
      pricePerSqft: 2500,
      carpetAreaSqft: 2160,
      superBuiltupSqft: 2160,
      loadingPct: "0.00",
      facing: "North",
      bhkConfig: "240 Sq.Yd Investment Plot",
      bedrooms: 0,
      bathrooms: 0,
      parkingSlots: 0,
      monthlyMaintenance: 1200,
      rating: "4.5",
      reviewCount: 52,
      amenities: ["Power Backup", "Gated Security"],
      highlights: [
        "8 mins from Rajiv Gandhi Intl Airport",
        "Bank Loan Available up to 75% (SBI/HDFC)",
        "Solar Street Lighting & Rainwater Harvesting",
      ],
      description:
        "High-ROI residential open plots near Shamshabad Airport and Pharma City corridor with 100% clear link documents and immediate bank loan.",
      flashDealTitle: null,
      flashDealExpiresAt: null,
      priceDropAmount: 150000,
      isTopSeller: false,
      viewsToday: 15,
      images: [
        "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "available", "available", "blocked",
        "available", "sold", "available", "available",
      ],
      tower: "Block A",
    },
    {
      slug: "gmr-aerocity-logistics-park-shamshabad",
      title: "GMR Aerocity Logistics Park, Shamshabad",
      developerName: "GMR Industrial Estates",
      propertyType: "commercial",
      locality: "Shamshabad",
      address: "Aerospace & Logistics Zone, Shamshabad, Hyderabad 501218",
      possessionStatus: "ready_to_move",
      possessionDate: "Ready to Move",
      reraId: "P02400006011",
      reraVerified: true,
      basePrice: 67500000,
      pricePerSqft: 4500,
      carpetAreaSqft: 14200,
      superBuiltupSqft: 15000,
      loadingPct: "5.33",
      facing: "West",
      bhkConfig: "15,000 sq.ft Grade-A Warehouse",
      bedrooms: 0,
      bathrooms: 4,
      parkingSlots: 12,
      monthlyMaintenance: 25000,
      rating: "4.8",
      reviewCount: 29,
      amenities: ["Power Backup", "EV Charging", "Gated Security", "Loading Dock"],
      highlights: [
        "12m Clear Height & FM2 Grade Flooring",
        "6 Hydraulic Dock Levelers + Fire Sprinklers",
        "Pre-Leased Yield Potential: 8.2% p.a.",
      ],
      description:
        "Institutional Grade-A industrial warehouse and e-commerce fulfillment hub inside GMR Aerocity with 40ft container bays and 24/7 customs access.",
      flashDealTitle: "Zero Brokerage • Immediate Lease Transfer",
      flashDealExpiresAt: hoursFromNow(24),
      priceDropAmount: 0,
      isTopSeller: false,
      viewsToday: 9,
      images: [
        "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "blocked", "sold", "available",
        "sold", "sold",
      ],
      tower: "Bay Hub 1",
    },
    {
      slug: "mindspace-commercial-hub-madhapur",
      title: "Mindspace Tech Hub, Madhapur",
      developerName: "K Raheja Corp",
      propertyType: "commercial",
      locality: "Madhapur",
      address: "Mindspace Cyberabad, Madhapur, Hyderabad 500081",
      possessionStatus: "under_construction",
      possessionDate: "Sep 2026",
      reraId: "P02400007120",
      reraVerified: true,
      basePrice: 42000000,
      pricePerSqft: 10500,
      carpetAreaSqft: 3400,
      superBuiltupSqft: 4000,
      loadingPct: "15.00",
      facing: "East",
      bhkConfig: "4,000 sq.ft Warm-Shell Office",
      bedrooms: 0,
      bathrooms: 3,
      parkingSlots: 6,
      monthlyMaintenance: 18000,
      rating: "4.8",
      reviewCount: 37,
      amenities: ["Power Backup", "EV Charging", "Gated Security", "Loading Dock"],
      highlights: [
        "LEED Gold Certified IT/ITES Tower",
        "Direct Skywalk to Mindspace Metro",
        "High-Speed Destination-Controlled Elevators",
      ],
      description:
        "Prime Grade-A commercial office plates in Madhapur's IT corridor ideal for GCCs, SaaS headquarters, and high-yield commercial investors.",
      flashDealTitle: null,
      flashDealExpiresAt: null,
      priceDropAmount: 1000000,
      isTopSeller: false,
      viewsToday: 14,
      images: [
        "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
      ],
      unitStatuses: [
        "available", "available", "blocked", "sold",
        "available", "sold",
      ],
      tower: "Tower B",
    },
  ];

  const insertedProperties: { id: string; slug: string; title: string; basePrice: number; locality: string }[] = [];

  for (const p of propertySeeds) {
    const [prop] = await db
      .insert(properties)
      .values({
        slug: p.slug,
        title: p.title,
        developerName: p.developerName,
        propertyType: p.propertyType,
        locality: p.locality,
        address: p.address,
        possessionStatus: p.possessionStatus,
        possessionDate: p.possessionDate,
        reraId: p.reraId,
        reraVerified: p.reraVerified,
        basePrice: p.basePrice,
        pricePerSqft: p.pricePerSqft,
        carpetAreaSqft: p.carpetAreaSqft,
        superBuiltupSqft: p.superBuiltupSqft,
        loadingPct: p.loadingPct,
        facing: p.facing,
        bhkConfig: p.bhkConfig,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        parkingSlots: p.parkingSlots,
        monthlyMaintenance: p.monthlyMaintenance,
        rating: p.rating,
        reviewCount: p.reviewCount,
        amenities: p.amenities,
        highlights: p.highlights,
        description: p.description,
        flashDealTitle: p.flashDealTitle,
        flashDealExpiresAt: p.flashDealExpiresAt,
        priceDropAmount: p.priceDropAmount,
        isTopSeller: p.isTopSeller,
        viewsToday: p.viewsToday,
      })
      .returning();

    insertedProperties.push({
      id: prop.id,
      slug: prop.slug,
      title: prop.title,
      basePrice: p.basePrice,
      locality: p.locality,
    });

    // Media entries (Images + Floor Plan + Brochure PDF)
    const mediaRows = p.images.map((url, idx) => ({
      propertyId: prop.id,
      mediaType: "image",
      url,
      title: idx === 0 ? "Exterior Elevation" : idx === 1 ? "Interior & Living" : "Clubhouse & Pool",
      sortOrder: idx,
    }));

    mediaRows.push(
      {
        propertyId: prop.id,
        mediaType: "floor_plan",
        url: `/api/floorplan/${p.slug}`,
        title: `${p.bhkConfig} Floor Plan`,
        sortOrder: 10,
      },
      {
        propertyId: prop.id,
        mediaType: "brochure_pdf",
        url: `/api/brochure/${p.slug}`,
        title: `${p.title} Official Brochure (PDF)`,
        sortOrder: 11,
      }
    );

    await db.insert(propertyMedia).values(mediaRows);

    // Multi-unit inventory matrix
    const unitRows = p.unitStatuses.map((status, idx) => {
      const floor = 14 - Math.floor(idx / 4);
      const col = (idx % 4) + 1;
      const unitNumber =
        p.propertyType === "plot"
          ? `P-${101 + idx}`
          : p.propertyType === "commercial"
          ? `B-${201 + idx}`
          : `${floor}0${col}`;
      return {
        propertyId: prop.id,
        towerOrPhase: p.tower,
        floorOrRow: floor,
        unitNumber,
        unitType: p.bhkConfig,
        carpetAreaSqft: p.carpetAreaSqft,
        superBuiltupSqft: p.superBuiltupSqft,
        facing: p.facing,
        price: p.basePrice + (floor - 10) * 150000,
        status,
      };
    });

    await db.insert(units).values(unitRows);
  }

  // 3. No dummy leads seeded — CRM starts clean with real buyer inquiries only
  void suresh;
  void ananya;

  return true;
}
