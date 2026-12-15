"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Home, LayoutGrid, List, Search, Star } from "lucide-react";
import { Header } from "./Header";
import { FilterSidebar, type FilterState } from "./FilterSidebar";
import { PropertyCard } from "./PropertyCard";
import { ComparisonTray } from "./ComparisonTray";
import { QuickBookingModal } from "./QuickBookingModal";
import { useShortlist } from "@/components/ShortlistProvider";
import type { PropertyItem } from "@/types/propmart";

interface StorefrontClientProps {
  initialProperties: PropertyItem[];
}

const DEFAULT_FILTERS: FilterState = {
  minBudget: 0,
  maxBudget: 100000000,
  propertyTypes: [],
  possessions: [],
  facings: [],
  minCarpetArea: 0,
  maxCarpetArea: 15000,
  amenities: [],
  commuteHub: "",
  maxDriveMins: 30,
};

export function StorefrontClient({ initialProperties }: StorefrontClientProps) {
  const { compareIds, wishlistIds } = useShortlist();
  const shortlistCount = compareIds.length || wishlistIds.length;
  const [searchQuery, setSearchQuery] = useState("");
  const [quickType, setQuickType] = useState("all");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState("featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [bookingProp, setBookingProp] = useState<PropertyItem | null>(null);

  const activeFilterCount =
    filters.propertyTypes.length +
    filters.possessions.length +
    filters.facings.length +
    filters.amenities.length +
    (filters.minBudget > 0 || filters.maxBudget < 100000000 ? 1 : 0) +
    (filters.minCarpetArea > 0 || filters.maxCarpetArea < 15000 ? 1 : 0);

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialProperties.filter((p) => {
      if (quickType !== "all" && p.propertyType !== quickType) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.locality.toLowerCase().includes(q) &&
        !p.developerName.toLowerCase().includes(q) &&
        !p.bhkConfig.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (p.basePrice < filters.minBudget) return false;
      if (filters.maxBudget < 100000000 && p.basePrice > filters.maxBudget) return false;
      if (filters.propertyTypes.length > 0 && !filters.propertyTypes.includes(p.propertyType)) {
        return false;
      }
      if (filters.possessions.length > 0 && !filters.possessions.includes(p.possessionStatus)) {
        return false;
      }
      if (filters.facings.length > 0 && !filters.facings.includes(p.facing)) {
        return false;
      }
      if (p.carpetAreaSqft < filters.minCarpetArea) return false;
      if (filters.maxCarpetArea < 15000 && p.carpetAreaSqft > filters.maxCarpetArea) return false;
      if (
        filters.amenities.length > 0 &&
        !filters.amenities.every((a) => p.amenities.includes(a))
      ) {
        return false;
      }
      if (filters.commuteHub) {
        const match = (p.commuteHubs || []).find((c) => c.hub === filters.commuteHub);
        if (!match || match.mins > filters.maxDriveMins) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price_asc") sorted.sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === "price_desc") sorted.sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === "ppsf_asc") sorted.sort((a, b) => a.pricePerSqft - b.pricePerSqft);
    else if (sortBy === "newest") {
      sorted.sort((a, b) => b.viewsToday - a.viewsToday);
    } else {
      sorted.sort((a, b) => Number(b.isTopSeller) - Number(a.isTopSeller));
    }
    return sorted;
  }, [initialProperties, searchQuery, quickType, filters, sortBy]);

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeType={quickType}
        onTypeChange={setQuickType}
        onToggleMobileFilters={() => setMobileFiltersOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      <main className="mx-auto flex max-w-[1440px] gap-6 px-4 py-5">
        <FilterSidebar
          filters={filters}
          onChange={setFilters}
          onReset={() => {
            setFilters(DEFAULT_FILTERS);
            setQuickType("all");
            setSearchQuery("");
          }}
          isOpenMobile={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
        />

        <div className="flex-1 min-w-0">
          {/* Results Header + Sort + Grid/List Toggle */}
          <div className="mb-3.5 flex items-center justify-between gap-2 sm:mb-4">
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-lg">
              <span className="sm:hidden">{filteredProperties.length} Properties</span>
              <span className="hidden sm:inline">
                Showing {filteredProperties.length} Properties in Hyderabad
              </span>
            </h1>

            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-2xs">
                <span className="hidden text-slate-500 sm:inline">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent font-semibold text-slate-900 focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="ppsf_asc">Best Price/Sq.Ft</option>
                  <option value="newest">Newest</option>
                </select>
              </div>

              <div className="hidden items-center rounded-lg border border-slate-200 bg-white p-0.5 sm:flex">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md p-1.5 ${
                    viewMode === "grid" ? "bg-slate-900 text-white" : "text-slate-500"
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-1.5 ${
                    viewMode === "list" ? "bg-slate-900 text-white" : "text-slate-500"
                  }`}
                  aria-label="List view"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {filteredProperties.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No Hyderabad properties match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setQuickType("all");
                  setSearchQuery("");
                }}
                className="mt-3 rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#0f172a]"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                  : "flex flex-col gap-4"
              }
            >
              {filteredProperties.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  viewMode={viewMode}
                  onBookSiteVisit={setBookingProp}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <ComparisonTray allProperties={initialProperties} />
      <QuickBookingModal property={bookingProp} onClose={() => setBookingProp(null)} />

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 py-2 text-[11px] font-medium text-slate-600 backdrop-blur-md md:hidden">
        <Link href="/" className="flex flex-col items-center gap-0.5 px-3 py-0.5 font-bold text-[#0f172a]">
          <Home className="h-4 w-4" />
          <span>Home</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-0.5"
        >
          <Search className="h-4 w-4" />
          <span>Filters</span>
        </button>
        <a href="#comparison-tray" className="relative flex flex-col items-center gap-0.5 px-3 py-0.5">
          <Star className="h-4 w-4" />
          <span>Shortlist</span>
          {shortlistCount > 0 && (
            <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f59e0b] px-1 text-[9px] font-bold text-[#0f172a]">
              {shortlistCount}
            </span>
          )}
        </a>
        <button
          type="button"
          onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
          className="flex flex-col items-center gap-0.5 px-3 py-0.5"
        >
          {viewMode === "grid" ? <List className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          <span>{viewMode === "grid" ? "Compact" : "Cards"}</span>
        </button>
      </nav>
    </div>
  );
}
