import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, desc, eq, gte, and } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { priceLocks, properties, propertyMedia, units } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureDbInitialized();
  const { slug } = await context.params;

  const [prop] = await db.select().from(properties).where(eq(properties.slug, slug));
  if (!prop) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const media = await db
    .select()
    .from(propertyMedia)
    .where(eq(propertyMedia.propertyId, prop.id))
    .orderBy(asc(propertyMedia.sortOrder));

  const propUnits = await db
    .select()
    .from(units)
    .where(eq(units.propertyId, prop.id))
    .orderBy(desc(units.floorOrRow), asc(units.unitNumber));

  return NextResponse.json({ property: prop, media, units: propUnits });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { slug } = await context.params;
  const body = await request.json();

  const [existing] = await db.select().from(properties).where(eq(properties.slug, slug));
  if (!existing) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  const [updated] = await db
    .update(properties)
    .set({
      title: body.title ?? existing.title,
      developerName: body.developerName ?? existing.developerName,
      propertyType: body.propertyType ?? existing.propertyType,
      locality: body.locality ?? existing.locality,
      address: body.address ?? existing.address,
      possessionStatus: body.possessionStatus ?? existing.possessionStatus,
      possessionDate: body.possessionDate ?? existing.possessionDate,
      reraId: body.reraId ?? existing.reraId,
      basePrice: body.basePrice !== undefined ? Number(body.basePrice) : existing.basePrice,
      pricePerSqft: body.pricePerSqft !== undefined ? Number(body.pricePerSqft) : existing.pricePerSqft,
      carpetAreaSqft: body.carpetAreaSqft !== undefined ? Number(body.carpetAreaSqft) : existing.carpetAreaSqft,
      superBuiltupSqft:
        body.superBuiltupSqft !== undefined ? Number(body.superBuiltupSqft) : existing.superBuiltupSqft,
      facing: body.facing ?? existing.facing,
      bhkConfig: body.bhkConfig ?? existing.bhkConfig,
      bedrooms: body.bedrooms !== undefined ? Number(body.bedrooms) : existing.bedrooms,
      bathrooms: body.bathrooms !== undefined ? Number(body.bathrooms) : existing.bathrooms,
      parkingSlots: body.parkingSlots !== undefined ? Number(body.parkingSlots) : existing.parkingSlots,
      monthlyMaintenance:
        body.monthlyMaintenance !== undefined ? Number(body.monthlyMaintenance) : existing.monthlyMaintenance,
      amenities: Array.isArray(body.amenities) ? body.amenities : existing.amenities,
      highlights: Array.isArray(body.highlights) ? body.highlights : existing.highlights,
      description: body.description ?? existing.description,
      flashDealTitle: body.flashDealTitle !== undefined ? body.flashDealTitle : existing.flashDealTitle,
      flashDealExpiresAt:
        body.flashDealExpiresAt !== undefined
          ? body.flashDealExpiresAt
            ? new Date(body.flashDealExpiresAt)
            : null
          : existing.flashDealExpiresAt,
      priceDropAmount:
        body.priceDropAmount !== undefined ? Number(body.priceDropAmount) : existing.priceDropAmount,
      isTopSeller: body.isTopSeller !== undefined ? Boolean(body.isTopSeller) : existing.isTopSeller,
      commuteHubs: Array.isArray(body.commuteHubs) ? body.commuteHubs : existing.commuteHubs,
      panoramaUrl: body.panoramaUrl !== undefined ? body.panoramaUrl : existing.panoramaUrl,
      mapsUrl: body.mapsUrl !== undefined ? body.mapsUrl : existing.mapsUrl,
      vastuDetails: body.vastuDetails !== undefined ? body.vastuDetails : existing.vastuDetails,
      assignedAgentId:
        body.assignedAgentId !== undefined
          ? body.assignedAgentId || null
          : existing.assignedAgentId,
      updatedAt: new Date(),
    })
    .where(eq(properties.id, existing.id))
    .returning();

  if (body.propertyType === "independent_house") {
    const existingUnits = await db.select().from(units).where(eq(units.propertyId, existing.id));
    if (existingUnits.length > 1) {
      await db.delete(units).where(eq(units.propertyId, existing.id));
      await db.insert(units).values({
        propertyId: existing.id,
        towerOrPhase: "Independent House",
        floorOrRow: 1,
        unitNumber: "House #1",
        unitType: updated.bhkConfig,
        carpetAreaSqft: updated.carpetAreaSqft,
        superBuiltupSqft: updated.superBuiltupSqft,
        facing: updated.facing,
        price: updated.basePrice,
        status: "available",
        compassBearing: Number(body.vastuDetails?.compassBearing ?? 90),
        vastuScore: Number(body.vastuDetails?.score ?? 100),
        vastuNotes: body.vastuDetails?.notes || `${updated.facing} Facing`,
        vastuDetails: body.vastuDetails || {},
      });
    }
  } else if (body.vastuDetails) {
    await db
      .update(units)
      .set({
        compassBearing: Number(body.vastuDetails.compassBearing ?? 90),
        vastuScore: Number(body.vastuDetails.score ?? 100),
        vastuNotes: body.vastuDetails.notes || `${updated.facing} Facing`,
        vastuDetails: body.vastuDetails,
      })
      .where(eq(units.propertyId, existing.id));
  }

  if (body.newMediaUrl) {
    await db.insert(propertyMedia).values({
      propertyId: existing.id,
      mediaType: body.newMediaType || "image",
      url: body.newMediaUrl,
      storageKey: body.newMediaKey ?? null,
      title: body.newMediaTitle || "Uploaded Media",
      sortOrder: 5,
    });
  }

  if (body.removeMediaId) {
    await db.delete(propertyMedia).where(eq(propertyMedia.id, body.removeMediaId));
  }

  // 30-Day Price-Drop Protection check
  if (body.basePrice !== undefined && Number(body.basePrice) < existing.basePrice) {
    const dropDiff = existing.basePrice - Number(body.basePrice);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    await db
      .update(priceLocks)
      .set({
        priceDropEligible: true,
        creditedAmount: dropDiff,
      })
      .where(
        and(
          eq(priceLocks.propertyId, existing.id),
          gte(priceLocks.createdAt, thirtyDaysAgo)
        )
      );
  }

  revalidatePath("/");
  revalidatePath(`/properties/${slug}`);

  const media = await db
    .select()
    .from(propertyMedia)
    .where(eq(propertyMedia.propertyId, existing.id))
    .orderBy(asc(propertyMedia.sortOrder));

  return NextResponse.json({ property: { ...updated, media } });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const { slug } = await context.params;
  const [deleted] = await db
    .delete(properties)
    .where(eq(properties.slug, slug))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id: deleted.id });
}
