import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, MessageCircle, Plus, ShieldCheck } from "lucide-react";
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

  const canHighlight = comparedProps.length >= 2;
  const minPrice = Math.min(...comparedProps.map((p) => p.basePrice));
  const minPpsf = Math.min(...comparedProps.map((p) => p.pricePerSqft));
  const maxCarpet = Math.max(...comparedProps.map((p) => p.carpetAreaSqft));
  const minMaint = Math.min(...comparedProps.map((p) => p.monthlyMaintenance));

  const allAmenities = Array.from(new Set(comparedProps.flatMap((p) => p.amenities)));

  const stickyLabelCls =
    "sticky left-0 z-10 w-28 min-w-[112px] border-r border-slate-200 bg-white p-3 font-semibold text-slate-700 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)] sm:w-48 sm:p-4";

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur-sm sm:px-6">
        <div className="mx-auto max-w-[1320px] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
              <span className="hidden sm:inline">to Hyderabad RealEstate</span>
            </Link>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Compare these Hyderabad properties on Hyderabad RealEstate:\n${comparedProps
                  .map((p, i) => `${i + 1}. ${p.title} — ${formatINR(p.basePrice)}`)
                  .join("\n")}\n\nComparison code: ${code}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#16a34a] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Share via WhatsApp</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 sm:text-lg">
                Side-by-Side Property Comparison
              </h1>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Comparing <strong>{comparedProps.length}</strong>{" "}
                {comparedProps.length === 1 ? "property" : "properties"} • Code:{" "}
                <span className="font-mono font-semibold text-slate-700">{code}</span>
                {canHighlight ? " • Best values in emerald" : ""}
              </p>
            </div>
            {comparedProps.length >= 2 && (
              <span className="text-[11px] font-medium text-slate-400 sm:hidden">
                Swipe horizontally →
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] space-y-4 px-3 py-4 sm:px-6 sm:py-6">
        {comparedProps.length < 2 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <span>
              Only <strong>1 property</strong> is in this comparison. Add at least 1 more property to compare side-by-side.
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0f172a] px-3 py-1.5 font-bold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Property
            </Link>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="sticky left-0 z-10 w-28 min-w-[112px] border-r border-slate-200 bg-slate-50 p-3 font-bold text-slate-700 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)] sm:w-48 sm:p-4">
                    Specification
                  </th>
                  {comparedProps.map((p) => (
                    <th key={p.id} className="min-w-[175px] p-3 align-top sm:min-w-[230px] sm:p-4">
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <img
                          src={
                            thumbMap.get(p.id) ||
                            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80"
                          }
                          alt={p.title}
                          className="h-24 w-full object-cover sm:h-28"
                        />
                        <div className="p-2.5">
                          <Link
                            href={`/properties/${p.slug}`}
                            className="line-clamp-2 text-xs font-bold text-slate-900 hover:text-amber-700 sm:text-sm"
                          >
                            {p.title}
                          </Link>
                          <div className="mt-0.5 truncate text-[11px] font-normal text-slate-500">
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
                  <td className={stickyLabelCls}>Total Price</td>
                  {comparedProps.map((p) => {
                    const isBest = canHighlight && p.basePrice === minPrice;
                    return (
                      <td
                        key={p.id}
                        className={`p-3 text-sm font-extrabold sm:p-4 ${
                          isBest ? "bg-emerald-50/70 text-emerald-700" : "text-slate-900"
                        }`}
                      >
                        <span>{formatINR(p.basePrice)}</span>
                        {isBest && (
                          <span className="ml-1.5 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold">
                            Best Price
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>Rate (₹ / sq.ft)</td>
                  {comparedProps.map((p) => {
                    const isBest = canHighlight && p.pricePerSqft === minPpsf;
                    return (
                      <td
                        key={p.id}
                        className={`p-3 font-bold sm:p-4 ${
                          isBest ? "bg-emerald-50/70 text-emerald-700" : "text-slate-800"
                        }`}
                      >
                        ₹{formatNumberIN(p.pricePerSqft)} / sq.ft
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>Est. Monthly EMI</td>
                  {comparedProps.map((p) => (
                    <td key={p.id} className="p-3 font-semibold text-slate-700 sm:p-4">
                      {formatINR(estimatePropertyEMI(p.basePrice))}/mo
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>Carpet vs Built-up</td>
                  {comparedProps.map((p) => {
                    const isBest = canHighlight && p.carpetAreaSqft === maxCarpet;
                    return (
                      <td
                        key={p.id}
                        className={`p-3 sm:p-4 ${
                          isBest ? "bg-emerald-50/70 font-bold text-emerald-700" : "text-slate-700"
                        }`}
                      >
                        {formatNumberIN(p.carpetAreaSqft)} / {formatNumberIN(p.superBuiltupSqft)} sq.ft
                        <div className="text-[11px] font-normal text-slate-500">
                          Loading: {p.loadingPct}%
                        </div>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>Maintenance</td>
                  {comparedProps.map((p) => {
                    const isBest = canHighlight && p.monthlyMaintenance === minMaint;
                    return (
                      <td
                        key={p.id}
                        className={`p-3 sm:p-4 ${
                          isBest ? "bg-emerald-50/70 font-bold text-emerald-700" : "text-slate-700"
                        }`}
                      >
                        ₹{formatNumberIN(p.monthlyMaintenance)}/mo
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>Possession</td>
                  {comparedProps.map((p) => (
                    <td key={p.id} className="p-3 font-medium text-slate-800 sm:p-4">
                      {p.possessionDate}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>Facing</td>
                  {comparedProps.map((p) => (
                    <td key={p.id} className="p-3 text-slate-800 sm:p-4">
                      {p.facing}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className={stickyLabelCls}>RERA ID</td>
                  {comparedProps.map((p) => (
                    <td key={p.id} className="p-3 sm:p-4">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        {p.reraId}
                      </span>
                    </td>
                  ))}
                </tr>
                {allAmenities.map((amenity) => (
                  <tr key={amenity}>
                    <td className="sticky left-0 z-10 w-28 min-w-[112px] border-r border-slate-200 bg-white p-3 font-medium text-slate-600 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)] sm:w-48 sm:p-3.5">
                      {amenity}
                    </td>
                    {comparedProps.map((p) => (
                      <td key={p.id} className="p-3 sm:p-3.5">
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
        </div>
      </main>
    </div>
  );
}
