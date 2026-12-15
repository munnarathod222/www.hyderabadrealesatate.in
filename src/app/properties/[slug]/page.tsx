import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { properties, propertyMedia, units, users } from "@/db/schema";
import { PropertyDetailClient } from "@/components/property/PropertyDetailClient";

export const dynamic = "force-dynamic";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureDbInitialized();
  const { slug } = await params;

  const [prop] = await db.select().from(properties).where(eq(properties.slug, slug));
  if (!prop) notFound();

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

  const assignedAgent = prop.assignedAgentId
    ? (await db.select().from(users).where(eq(users.id, prop.assignedAgentId)))[0]
    : null;

  return (
    <PropertyDetailClient
      property={{
        ...prop,
        media,
        assignedAgent: assignedAgent
          ? { id: assignedAgent.id, name: assignedAgent.name, phone: assignedAgent.phone }
          : null,
      }}
      units={propUnits}
    />
  );
}
