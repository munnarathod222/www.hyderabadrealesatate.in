import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { properties } from "@/db/schema";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await ensureDbInitialized();
  const { slug } = await context.params;
  const [prop] = await db.select().from(properties).where(eq(properties.slug, slug));

  const title = prop?.title ?? "Floor Plan";
  const bhk = prop?.bhkConfig ?? "3 BHK";
  const carpet = prop?.carpetAreaSqft ?? 1290;
  const sba = prop?.superBuiltupSqft ?? 1650;
  const facing = prop?.facing ?? "East";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
  <rect width="800" height="520" fill="#f8fafc"/>
  <rect x="24" y="24" width="752" height="472" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <text x="48" y="62" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" fill="#0f172a">${title} — ${bhk}</text>
  <text x="48" y="84" font-family="Inter, Arial, sans-serif" font-size="13" fill="#475569">Carpet Area: ${carpet} sq.ft  |  Super Built-up: ${sba} sq.ft  |  ${facing} Facing</text>

  <!-- Living & Dining -->
  <rect x="48" y="110" width="320" height="210" fill="#eff6ff" stroke="#1e293b" stroke-width="2.5"/>
  <text x="208" y="210" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700" fill="#1e293b">LIVING &amp; DINING</text>
  <text x="208" y="232" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" fill="#475569">22'0" x 14'6"</text>

  <!-- Master Bedroom -->
  <rect x="368" y="110" width="210" height="175" fill="#ecfdf5" stroke="#1e293b" stroke-width="2.5"/>
  <text x="473" y="192" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#065f46">MASTER SUITE</text>
  <text x="473" y="212" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" fill="#047857">15'0" x 12'6"</text>

  <!-- Bedroom 2 -->
  <rect x="578" y="110" width="174" height="175" fill="#fefce8" stroke="#1e293b" stroke-width="2.5"/>
  <text x="665" y="192" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#854d0e">BEDROOM 2</text>
  <text x="665" y="212" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" fill="#a16207">12'6" x 11'6"</text>

  <!-- Kitchen & Utility -->
  <rect x="48" y="320" width="200" height="150" fill="#fff7ed" stroke="#1e293b" stroke-width="2.5"/>
  <text x="148" y="392" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#9a3412">MODULAR KITCHEN</text>
  <text x="148" y="412" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" fill="#c2410c">12'0" x 9'6"</text>

  <!-- Balcony -->
  <rect x="248" y="320" width="120" height="150" fill="#f0fdf4" stroke="#1e293b" stroke-width="2.5" stroke-dasharray="6 4"/>
  <text x="308" y="392" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="#166534">SIT-OUT</text>
  <text x="308" y="412" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" fill="#15803d">BALCONY</text>

  <!-- Bedroom 3 / Study -->
  <rect x="368" y="285" width="210" height="185" fill="#f8fafc" stroke="#1e293b" stroke-width="2.5"/>
  <text x="473" y="372" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#1e293b">BEDROOM 3 / OFFICE</text>
  <text x="473" y="392" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" fill="#475569">13'0" x 11'0"</text>

  <!-- Bathrooms -->
  <rect x="578" y="285" width="174" height="185" fill="#f1f5f9" stroke="#1e293b" stroke-width="2.5"/>
  <text x="665" y="372" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="#334155">BATHROOMS &amp; DRESS</text>
  <text x="665" y="392" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" fill="#64748b">8'0" x 5'6" (x2)</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
