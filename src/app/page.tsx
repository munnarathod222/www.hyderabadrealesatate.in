import { asc, desc } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { properties, propertyMedia } from "@/db/schema";
import { StorefrontClient } from "@/components/storefront/StorefrontClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  await ensureDbInitialized();
  const allProps = await db
    .select()
    .from(properties)
    .orderBy(desc(properties.isTopSeller), asc(properties.createdAt));

  const allMedia = await db
    .select()
    .from(propertyMedia)
    .orderBy(asc(propertyMedia.sortOrder));

  const mediaMap = new Map<string, typeof allMedia>();
  for (const m of allMedia) {
    const arr = mediaMap.get(m.propertyId) ?? [];
    arr.push(m);
    mediaMap.set(m.propertyId, arr);
  }

  const hydrated = allProps.map((p) => ({
    ...p,
    media: mediaMap.get(p.id) ?? [],
  }));

  return <StorefrontClient initialProperties={hydrated} />;
}
