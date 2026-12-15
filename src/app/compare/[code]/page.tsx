import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { db, ensureDbInitialized } from "@/db";
import { comparisonCarts, properties, propertyMedia } from "@/db/schema";
import { estimatePropertyEMI, formatINR, formatNumberIN } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await ensureDbInitialized();
  const { code } = await params;

  const [cart] = await db
    .select()
    .from(comparisonCarts)
    .where(eq(comparisonCarts.shareCode, code));

  const propIds = cart?.propertyIds ?? [];
  const comparedProps =
    propIds.length > 0
      ? await db.select().from(properties).where(inArray(properties.id, propIds))
      : await db.select().from(properties).limit(3);

  const allMedia = await db.select().from(propertyMedia);
  const thumbMap = new Map<string, string>();
  for (const m of allMedia) {
    if (m.mediaType === "image" && !thumbMap.has(m.propertyId)) {
      thumbMap.set(m.propertyId, m.url);
    }
  }

  const minPrice = Math.min(...comparedProps.map((p) => p.basePrice));
  const minPpsf = Math.min(...comparedProps.map((p) => p.pricePerSqft));
  const maxCarpet = Math.max(...comparedProps.map((p) => p.carpetAreaSqft));
  const minMaint = Math.min(...comparedProps.map((p) => p.monthlyMaintenance));

  const allAmenities = Array.from(
    new Set(comparedProps.flatMap((p) => p.amenities))
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Hyderabad RealEstate
            </Link>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                Side-by-Side Property Comparison
              </h1>
              <p className="text-xs text-slate-500">
                Share Code: <span className="font-mono font-semibold">{code}</span> • Best values highlighted in emerald
              </p>
            </div>
          </div>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Compare these Hyderabad properties on Hyderabad RealEstate: ${comparedProps
                .map((p) => `${p.title} (${formatINR(p.basePrice)})`)
                .join(" vs ")}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#16a34a] px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            Share via WhatsApp
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] overflow-x-auto px-4 py-6">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="w-52 p-4 font-bold text-slate-700">Specification</th>
                {comparedProps.map((p) => (
                  <th key={p.id} className="p-4 align-top">
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <img
                        src={
                          thumbMap.get(p.id) ||
                          "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80"
                        }
                        alt={p.title}
                        className="h-28 w-full object-cover"
                      />
                      <div className="p-2.5">
                        <Link
                          href={`/properties/${p.slug}`}
                          className="text-sm font-bold text-slate-900 hover:text-amber-700"
                        >
                          {p.title}
                        </Link>
                        <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                          {p.bhkConfig} • {p.locality}
                        </div>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-semibold text-slate-700">Total Price</td>
                {comparedProps.map((p) => (
                  <td
                    key={p.id}
                    className={`p-4 text-sm font-extrabold ${
                      p.basePrice === minPrice ? "bg-emerald-50/70 text-emerald-700" : "text-slate-900"
                    }`}
                  >
                    {formatINR(p.basePrice)}
                    {p.basePrice === minPrice && (
                      <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold">
                        Best Price
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Rate (₹ / sq.ft)</td>
                {comparedProps.map((p) => (
                  <td
                    key={p.id}
                    className={`p-4 font-bold ${
                      p.pricePerSqft === minPpsf ? "bg-emerald-50/70 text-emerald-700" : "text-slate-800"
                    }`}
                  >
                    ₹{formatNumberIN(p.pricePerSqft)} / sq.ft
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Est. Monthly EMI</td>
                {comparedProps.map((p) => (
                  <td key={p.id} className="p-4 font-semibold text-slate-700">
                    {formatINR(estimatePropertyEMI(p.basePrice))}/mo
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">
                  Carpet vs Super Built-up (Loading %)
                </td>
                {comparedProps.map((p) => (
                  <td
                    key={p.id}
                    className={`p-4 ${
                      p.carpetAreaSqft === maxCarpet ? "bg-emerald-50/70 font-bold text-emerald-700" : "text-slate-700"
                    }`}
                  >
                    {formatNumberIN(p.carpetAreaSqft)} / {formatNumberIN(p.superBuiltupSqft)} sq.ft
                    <div className="text-[11px] text-slate-500">Loading: {p.loadingPct}%</div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Monthly Maintenance</td>
                {comparedProps.map((p) => (
                  <td
                    key={p.id}
                    className={`p-4 ${
                      p.monthlyMaintenance === minMaint ? "bg-emerald-50/70 font-bold text-emerald-700" : "text-slate-700"
                    }`}
                  >
                    ₹{formatNumberIN(p.monthlyMaintenance)}/mo
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Possession</td>
                {comparedProps.map((p) => (
                  <td key={p.id} className="p-4 font-medium text-slate-800">
                    {p.possessionDate}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">Facing</td>
                {comparedProps.map((p) => (
                  <td key={p.id} className="p-4 text-slate-800">
                    {p.facing}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">RERA ID</td>
                {comparedProps.map((p) => (
                  <td key={p.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {p.reraId}
                    </span>
                  </td>
                ))}
              </tr>
              {allAmenities.map((amenity) => (
                <tr key={amenity}>
                  <td className="p-3.5 font-medium text-slate-600">{amenity}</td>
                  {comparedProps.map((p) => (
                    <td key={p.id} className="p-3.5">
                      {p.amenities.includes(amenity) ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
