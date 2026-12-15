"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Home,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { estimatePropertyEMI, formatCountdown, formatINR, formatNumberIN } from "@/lib/format";
import { BuyBox } from "./BuyBox";
import { EmiCalculator } from "./EmiCalculator";
import { RentVsBuySimulator } from "./RentVsBuySimulator";
import { CadFloorPlanEditor } from "./CadFloorPlanEditor";
import { VastuFloorPlanSvg } from "./VastuFloorPlanSvg";
import type { PropertyItem, UnitItem } from "@/types/propmart";

interface PropertyDetailClientProps {
  property: PropertyItem;
  units: UnitItem[];
}

export function PropertyDetailClient({ property, units }: PropertyDetailClientProps) {
  const images = property.media.filter((m) => m.mediaType === "image");
  const floorPlans = property.media.filter((m) => m.mediaType === "floor_plan");
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<"floor_plan" | "specs">("floor_plan");

  useEffect(() => {
    let sid = localStorage.getItem("propmart_sid");
    if (!sid) {
      sid = "pm-" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("propmart_sid", sid);
    }
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sid,
        propertyId: property.id,
        eventType: "property_view",
      }),
    }).catch(() => {});
  }, [property.id]);

  const countdown = formatCountdown(property.flashDealExpiresAt);

  // Group units by floor for the Live Unit Matrix Preview
  const floors = Array.from(new Set(units.map((u) => u.floorOrRow))).sort((a, b) => b - a);
  const towerName = units[0]?.towerOrPhase || "Tower A";

  return (
    <div className="min-h-screen bg-slate-50 pb-24 lg:pb-16">
      {/* Clean Top Bar matching mockup #2 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between">
          <Link href="/login" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5">
              <img src="/logo.jpg" alt="Hyderabad RealEstate" className="h-full w-full object-contain" />
            </div>
            <span className="text-lg font-bold text-slate-900">Hyderabad RealEstate</span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/" className="font-semibold text-slate-700 hover:text-slate-950">
              ← Back to All Properties
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1380px] px-4 py-5">
        {/* Breadcrumb */}
        <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">
            Real Estate
          </Link>
          <span>›</span>
          <span>Hyderabad</span>
          <span>›</span>
          <span>{property.locality}</span>
          <span>›</span>
          <span className="font-semibold text-slate-900">{property.title}</span>
        </nav>

        {/* Title & Trust Badges */}
        <div className="mb-5">
          <h1 className="text-2xl font-extrabold text-slate-950 sm:text-3xl">
            {property.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {property.address} — {property.bhkConfig}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <a
              href={
                property.mapsUrl && !property.mapsUrl.includes("goo.gl")
                  ? property.mapsUrl
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      property.address || `${property.title}, ${property.locality}, Hyderabad`
                    )}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
            >
              <MapPin className="h-3.5 w-3.5" />
              Get Directions (Google Maps)
            </a>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              RERA Verified: {property.reraId}
            </span>
            {property.reviewCount > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {property.rating} ({property.reviewCount})
              </span>
            )}
            {property.isTopSeller && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                <Flame className="h-3.5 w-3.5 text-amber-600" />
                Top Seller in {property.locality}
              </span>
            )}
          </div>
        </div>

        {/* 2-Column Main Grid + Sticky Buy Box */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 8 Columns */}
          <div className="space-y-6 lg:col-span-8">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              {/* Gallery */}
              <div className="md:col-span-6">
                <div className="relative h-72 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <img
                    src={
                      images[activeImgIdx]?.url ||
                      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80"
                    }
                    alt={property.title}
                    className="h-full w-full object-cover"
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImgIdx((prev) => (prev - 1 + images.length) % images.length)
                        }
                        className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveImgIdx((prev) => (prev + 1) % images.length)}
                        className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>

                {/* Thumbnail Strip */}
                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImgIdx(idx)}
                      className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                        activeImgIdx === idx ? "border-[#0f172a]" : "border-slate-200"
                      }`}
                    >
                      <img src={img.url} alt={img.title} className="h-full w-full object-cover" />
                      <span className="absolute bottom-0 left-0 right-0 bg-black/60 px-1 py-0.5 text-[9px] text-white truncate">
                        {img.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Flash Offer + Key Features + Live Unit Matrix Preview */}
              <div className="space-y-4 md:col-span-6">
                {property.flashDealTitle && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950">
                    <Zap className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      {property.flashDealTitle}
                      {countdown && (
                        <span className="ml-1 font-bold text-red-600">
                          (Ends in {countdown})
                        </span>
                      )}
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="text-sm font-bold text-slate-900">Key Features</h2>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Home className="h-3.5 w-3.5 text-slate-400" />
                      <span>{property.possessionDate}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {property.bhkConfig.split(" ")[0]} • {formatNumberIN(property.superBuiltupSqft)} sq.ft
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Compass className="h-3.5 w-3.5 text-slate-400" />
                      <span>{property.facing} Facing</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                      <span>{property.availableUnitsCount} Units Available</span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
                    {property.amenities.map((a) => (
                      <span
                        key={a}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Live Unit Matrix Preview (Apartments/Commercial), Villa/Plot Grid, or Single House Availability */}
                {property.propertyType === "independent_house" || units.length <= 1 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        Property Availability & Vastu
                      </h2>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        {units[0]?.vastuScore ?? property.vastuDetails?.score ?? 100}% Vastu
                      </span>
                    </div>
                    {units[0] && (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                        <div className="text-xs">
                          <div className="font-bold text-slate-900">
                            {units[0].unitNumber} • {units[0].facing} Facing
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {units[0].vastuNotes}
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white uppercase">
                          {units[0].status}
                        </span>
                      </div>
                    )}
                  </div>
                ) : property.propertyType === "villa" || property.propertyType === "plot" ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        {property.propertyType === "villa" ? "Villa Availability" : "Plot Availability"}{" "}
                        ({towerName})
                      </h2>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Real-Time Stock
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {units.slice(0, 12).map((u) => {
                        const cls =
                          u.status === "available"
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                            : u.status === "blocked"
                            ? "border-amber-300 bg-amber-50 text-amber-900"
                            : "border-red-300 bg-red-50 text-red-800";
                        return (
                          <div
                            key={u.id}
                            title={`${property.propertyType === "villa" ? "Villa" : "Plot"} ${u.unitNumber} • ${u.facing} • ${u.status.toUpperCase()}`}
                            className={`rounded-lg border px-2 py-1.5 text-center ${cls}`}
                          >
                            <div className="font-mono text-[11px] font-bold">
                              {property.propertyType === "villa" ? "Villa" : "Plot"} {u.unitNumber}
                            </div>
                            <div className="text-[10px] opacity-80">
                              {u.facing} • {u.status}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        Live Unit Matrix Preview ({towerName})
                      </h2>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Real-Time Stock
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      {floors.slice(0, 5).map((floor) => {
                        const floorUnits = units.filter((u) => u.floorOrRow === floor);
                        return (
                          <div key={floor} className="flex items-center gap-1.5 text-[11px]">
                            <span className="w-14 shrink-0 font-semibold text-slate-500">
                              Floor {floor}
                            </span>
                            <div className="grid flex-1 grid-cols-4 gap-1.5">
                              {floorUnits.slice(0, 4).map((u) => {
                                const cls =
                                  u.status === "available"
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                    : u.status === "blocked"
                                    ? "border-amber-300 bg-amber-50 text-amber-800"
                                    : "border-red-300 bg-red-50 text-red-800";
                                return (
                                  <div
                                    key={u.id}
                                    title={`${u.unitNumber} • ${u.status.toUpperCase()}`}
                                    className={`rounded border py-1 text-center font-mono text-[11px] font-bold ${cls}`}
                                  >
                                    {u.unitNumber}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-2.5 flex items-center gap-4 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Available
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> Blocked
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-xs bg-red-500" /> Sold
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Floor Plan & Specifications Tabs + EMI Calculator */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-6">
                <div className="flex gap-4 border-b border-slate-200 pb-2.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTab("floor_plan")}
                    className={`pb-2 -mb-2.5 border-b-2 ${
                      activeTab === "floor_plan"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500"
                    }`}
                  >
                    Floor Plan & Dimensions
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("specs")}
                    className={`pb-2 -mb-2.5 border-b-2 ${
                      activeTab === "specs"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500"
                    }`}
                  >
                    Specifications & RERA
                  </button>
                </div>

                {activeTab === "floor_plan" ? (
                  <div className="mt-4">
                    {floorPlans[0]?.url ? (
                      <img
                        src={floorPlans[0].url}
                        alt="Floor plan"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50"
                      />
                    ) : property.vastuDetails?.cadDrawing ? (
                      <CadFloorPlanEditor
                        title={property.title}
                        facing={property.facing}
                        superBuiltupSqft={property.superBuiltupSqft}
                        vastuScore={property.vastuDetails?.score ?? units[0]?.vastuScore ?? 100}
                        drawing={property.vastuDetails.cadDrawing}
                      />
                    ) : (
                      <VastuFloorPlanSvg
                        title={property.title}
                        facing={property.facing}
                        bedrooms={property.bedrooms}
                        halls={property.vastuDetails?.hallsCount ?? 1}
                        otherRooms={property.vastuDetails?.otherRooms ?? ["Dining Room"]}
                        carpetAreaSqft={property.carpetAreaSqft}
                        superBuiltupSqft={property.superBuiltupSqft}
                        vastuScore={property.vastuDetails?.score ?? units[0]?.vastuScore ?? 100}
                        kitchenZone={property.vastuDetails?.kitchenZone}
                        masterSuite={property.vastuDetails?.masterSuite}
                        zones={property.vastuDetails?.zones}
                      />
                    )}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5 text-xs text-slate-700">
                    <p className="leading-relaxed">{property.description}</p>
                    <div className="space-y-1.5 pt-2">
                      {property.highlights.map((h) => (
                        <div key={h} className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 pt-2">
                      <div>Carpet Area: <strong>{formatNumberIN(property.carpetAreaSqft)} sq.ft</strong></div>
                      <div>Super Built-up: <strong>{formatNumberIN(property.superBuiltupSqft)} sq.ft</strong></div>
                      <div>Loading %: <strong>{property.loadingPct}%</strong></div>
                      <div>Maintenance: <strong>₹{formatNumberIN(property.monthlyMaintenance)}/mo</strong></div>
                    </div>
                  </div>
                )}
              </div>

              <div className="md:col-span-6">
                <EmiCalculator basePrice={property.basePrice} />
              </div>
            </div>

            <RentVsBuySimulator basePrice={property.basePrice} />

            {/* Embedded Interactive Location Map */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Property Location &amp; Neighborhood Map
                  </h3>
                  <p className="text-xs text-slate-500">{property.address || property.locality}</p>
                </div>
                <a
                  href={
                    property.mapsUrl && !property.mapsUrl.includes("goo.gl")
                      ? property.mapsUrl
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          property.address || `${property.title}, ${property.locality}, Hyderabad`
                        )}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Directions
                </a>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <iframe
                  title={`${property.title} Map`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    property.address || `${property.locality}, Hyderabad`
                  )}&z=15&output=embed`}
                  className="h-64 w-full border-0"
                  loading="lazy"
                />
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Sticky Amazon Buy Box */}
          <div id="buy-box" className="lg:col-span-4">
            <BuyBox property={property} />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Bar for instant Site Visit scroll */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-sm lg:hidden">
        <div>
          <div className="text-base font-extrabold text-slate-950">
            {formatINR(property.basePrice)}
          </div>
          <div className="text-[11px] font-medium text-slate-500">
            EMI {formatINR(estimatePropertyEMI(property.basePrice))}/mo
          </div>
        </div>
        <a
          href="#buy-box"
          className="rounded-xl bg-[#f59e0b] px-5 py-2.5 text-xs font-extrabold text-[#0f172a] shadow-sm"
        >
          Book Site Visit
        </a>
      </div>
    </div>
  );
}
