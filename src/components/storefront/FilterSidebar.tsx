"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, X } from "lucide-react";
import { formatINR } from "@/lib/format";

export interface FilterState {
  minBudget: number;
  maxBudget: number;
  propertyTypes: string[];
  possessions: string[];
  facings: string[];
  minCarpetArea: number;
  maxCarpetArea: number;
  amenities: string[];
  commuteHub: string;
  maxDriveMins: number;
}

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

const PROPERTY_TYPES = [
  { value: "independent_house", label: "Independent House" },
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Villa" },
  { value: "plot", label: "Plot" },
  { value: "commercial", label: "Commercial / Warehouse" },
];

const POSSESSIONS = [
  { value: "ready_to_move", label: "Ready to Move" },
  { value: "under_construction", label: "Under Construction" },
  { value: "new_launch", label: "New Launch" },
];

const FACINGS = ["East", "West", "North", "South", "North-East"];

const AMENITIES = [
  "Clubhouse",
  "Swimming Pool",
  "Power Backup",
  "EV Charging",
  "Gated Security",
  "Loading Dock",
];

const HYDERABAD_HUBS = [
  "HITEC City",
  "Financial District",
  "Gachibowli",
  "Kokapet",
  "Shamshabad Airport",
  "Medchal",
  "ORR Exit",
];

function FilterSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-200 py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between text-left text-xs font-bold uppercase tracking-wide text-slate-800"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>
      {open && <div className="mt-2.5 space-y-2">{children}</div>}
    </div>
  );
}

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  isOpenMobile = false,
  onCloseMobile,
}: FilterSidebarProps) {
  const toggleArrayValue = (key: "propertyTypes" | "possessions" | "facings" | "amenities", val: string) => {
    const current = filters[key];
    const next = current.includes(val)
      ? current.filter((item) => item !== val)
      : [...current, val];
    onChange({ ...filters, [key]: next });
  };

  const sidebarContent = (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h2 className="text-sm font-bold text-slate-900">Filter Properties</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Budget Range Dual-Slider */}
      <FilterSection title="Budget">
        <div className="text-xs font-semibold text-slate-700">
          {formatINR(filters.minBudget)} – {filters.maxBudget >= 100000000 ? "₹10Cr+" : formatINR(filters.maxBudget)}
        </div>
        <div className="space-y-1.5 pt-1">
          <input
            type="range"
            min={0}
            max={100000000}
            step={1000000}
            value={filters.minBudget}
            onChange={(e) => {
              const val = Math.min(Number(e.target.value), filters.maxBudget - 1000000);
              onChange({ ...filters, minBudget: val });
            }}
            className="h-1.5 w-full cursor-pointer accent-[#f59e0b]"
          />
          <input
            type="range"
            min={0}
            max={100000000}
            step={1000000}
            value={filters.maxBudget}
            onChange={(e) => {
              const val = Math.max(Number(e.target.value), filters.minBudget + 1000000);
              onChange({ ...filters, maxBudget: val });
            }}
            className="h-1.5 w-full cursor-pointer accent-[#f59e0b]"
          />
        </div>
      </FilterSection>

      {/* Property Type */}
      <FilterSection title="Property Type">
        {PROPERTY_TYPES.map((t) => (
          <label key={t.value} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={filters.propertyTypes.includes(t.value)}
              onChange={() => toggleArrayValue("propertyTypes", t.value)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0f172a]"
            />
            <span>{t.label}</span>
          </label>
        ))}
      </FilterSection>

      {/* Possession Status */}
      <FilterSection title="Possession">
        {POSSESSIONS.map((p) => (
          <label key={p.value} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={filters.possessions.includes(p.value)}
              onChange={() => toggleArrayValue("possessions", p.value)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0f172a]"
            />
            <span>{p.label}</span>
          </label>
        ))}
      </FilterSection>

      {/* Facing */}
      <FilterSection title="Facing">
        {FACINGS.map((f) => (
          <label key={f} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={filters.facings.includes(f)}
              onChange={() => toggleArrayValue("facings", f)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0f172a]"
            />
            <span>{f}</span>
          </label>
        ))}
      </FilterSection>

      {/* Carpet Area Range */}
      <FilterSection title="Carpet Area (sq.ft)">
        <div className="text-xs font-semibold text-slate-700">
          {filters.minCarpetArea.toLocaleString("en-IN")} –{" "}
          {filters.maxCarpetArea >= 15000 ? "15,000+" : filters.maxCarpetArea.toLocaleString("en-IN")} sq.ft
        </div>
        <div className="space-y-1.5 pt-1">
          <input
            type="range"
            min={0}
            max={15000}
            step={100}
            value={filters.minCarpetArea}
            onChange={(e) => {
              const val = Math.min(Number(e.target.value), filters.maxCarpetArea - 200);
              onChange({ ...filters, minCarpetArea: val });
            }}
            className="h-1.5 w-full cursor-pointer accent-[#f59e0b]"
          />
          <input
            type="range"
            min={0}
            max={15000}
            step={100}
            value={filters.maxCarpetArea}
            onChange={(e) => {
              const val = Math.max(Number(e.target.value), filters.minCarpetArea + 200);
              onChange({ ...filters, maxCarpetArea: val });
            }}
            className="h-1.5 w-full cursor-pointer accent-[#f59e0b]"
          />
        </div>
      </FilterSection>

      {/* Commute-Time & Isochrone Filter */}
      <FilterSection title="Commute Time (Hyderabad Hubs)">
        <select
          value={filters.commuteHub}
          onChange={(e) => onChange({ ...filters, commuteHub: e.target.value })}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
        >
          <option value="">Any Office / Landmark</option>
          {HYDERABAD_HUBS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        {filters.commuteHub && (
          <div className="pt-1">
            <div className="flex justify-between text-[11px] font-semibold text-slate-700">
              <span>Max Drive Time</span>
              <span className="text-amber-700">≤ {filters.maxDriveMins} mins</span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              step={5}
              value={filters.maxDriveMins}
              onChange={(e) => onChange({ ...filters, maxDriveMins: Number(e.target.value) })}
              className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#f59e0b]"
            />
          </div>
        )}
      </FilterSection>

      {/* Amenities */}
      <FilterSection title="Amenities">
        {AMENITIES.map((a) => (
          <label key={a} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={filters.amenities.includes(a)}
              onChange={() => toggleArrayValue("amenities", a)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#0f172a]"
            />
            <span>{a}</span>
          </label>
        ))}
      </FilterSection>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 md:block">{sidebarContent}</aside>
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex bg-black/50 md:hidden">
          <div className="h-full w-80 max-w-full overflow-y-auto bg-slate-50 p-3">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
