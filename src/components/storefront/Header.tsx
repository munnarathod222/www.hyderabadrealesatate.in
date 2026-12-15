"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Search,
  ShoppingCart,
  SlidersHorizontal,
} from "lucide-react";
import { useShortlist } from "@/components/ShortlistProvider";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeType: string;
  onTypeChange: (type: string) => void;
  onToggleMobileFilters?: () => void;
  activeFilterCount?: number;
}

const QUICK_PILLS = [
  { key: "all", label: "All" },
  { key: "apartment", label: "Apartments" },
  { key: "independent_house", label: "Independent Houses" },
  { key: "villa", label: "Villas" },
  { key: "plot", label: "Plots" },
  { key: "commercial", label: "Commercial" },
];

export function Header({
  searchQuery,
  onSearchChange,
  activeType,
  onTypeChange,
  onToggleMobileFilters,
  activeFilterCount = 0,
}: HeaderProps) {
  const { compareIds, wishlistIds } = useShortlist();
  const totalCart = compareIds.length || wishlistIds.length;

  return (
    <header className="sticky top-0 z-40 bg-[#131921] text-white shadow-md">
      <div className="mx-auto max-w-[1440px] px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Brand (Clicking logo opens hidden Admin/CRM login) + Shortlist badge */}
          <div className="flex items-center gap-3">
            <Link href="/login" className="flex items-center gap-2.5 group">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-sm">
                <img src="/logo.jpg" alt="Hyderabad RealEstate" className="h-full w-full object-contain" />
              </div>
              <div className="leading-tight">
                <div className="text-lg font-bold tracking-tight text-white">
                  Hyderabad <span className="text-[#f59e0b]">RealEstate</span>
                </div>
                <div className="hidden text-[10px] text-slate-300 sm:block">
                  Verified Homes, Villas &amp; Plots
                </div>
              </div>
            </Link>

            <Link
              href={compareIds.length > 0 ? "#comparison-tray" : "#"}
              className="hidden items-center gap-1.5 rounded-md border border-slate-700 bg-[#1e293b] px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:border-[#f59e0b] sm:inline-flex"
            >
              <ShoppingCart className="h-3.5 w-3.5 text-[#f59e0b]" />
              <span>Shortlist ({totalCart})</span>
            </Link>
          </div>

          {/* Center: Amazon-style search bar */}
          <div className="order-3 w-full md:order-2 md:max-w-2xl md:flex-1">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search locality, project, or developer (e.g., Gachibowli, Hyderabad)"
                className="w-full rounded-lg border-0 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f59e0b]"
              />
              {onToggleMobileFilters && (
                <button
                  type="button"
                  onClick={onToggleMobileFilters}
                  className="ml-2 flex items-center gap-1.5 rounded-lg bg-[#1e293b] px-3 py-2 text-xs font-medium text-white md:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Location */}
          <div className="order-2 flex items-center gap-3 md:order-3">
            <div className="hidden items-center gap-1.5 text-xs text-slate-300 lg:flex">
              <MapPin className="h-4 w-4 text-[#f59e0b]" />
              <div className="leading-tight">
                <div className="text-[10px] text-slate-400">Deliver to:</div>
                <div className="font-semibold text-white">Hyderabad</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Pills Row */}
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto snap-x no-scrollbar pb-0.5 pr-4">
          {QUICK_PILLS.map((pill) => {
            const isActive = activeType === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onTypeChange(pill.key)}
                className={`shrink-0 snap-start whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "bg-[#f59e0b] text-[#0f172a]"
                    : "border border-slate-700 bg-[#1e293b] text-slate-200 hover:border-slate-500"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
