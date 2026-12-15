import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { inArray, like } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { leads, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

const SEED_SLUGS = [
  "prestige-high-fields-gachibowli",
  "aura-green-meadows-kokapet",
  "vasavi-urban-heights-miyapur",
  "my-home-bhooja-hitec-city",
  "aparna-zenon-financial-district",
  "jayabheri-peak-villas-jubilee-hills",
  "vertex-bougainvillea-plots-mokila",
  "tmr-terrain-enclave-shamshabad",
  "gmr-aerocity-logistics-park-shamshabad",
  "mindspace-commercial-hub-madhapur",
];

export async function DELETE() {
  await ensureDbInitialized();
  const user = await getSessionUser();
  if (!user || user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const deletedProps = await db
    .delete(properties)
    .where(inArray(properties.slug, SEED_SLUGS))
    .returning();

  const deletedLeads = await db
    .delete(leads)
    .where(like(leads.email, "%@example.com"))
    .returning();

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/crm");

  return NextResponse.json({
    ok: true,
    removedProperties: deletedProps.length,
    removedLeads: deletedLeads.length,
  });
}
