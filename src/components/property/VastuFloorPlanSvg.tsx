"use client";

import React, { useState } from "react";
import type { VastuZoneItem } from "@/types/propmart";

interface VastuFloorPlanSvgProps {
  title: string;
  facing: string;
  bedrooms: number;
  halls: number;
  otherRooms: string[];
  carpetAreaSqft: number;
  superBuiltupSqft: number;
  vastuScore?: number;
  kitchenZone?: string;
  masterSuite?: string;
  zones?: VastuZoneItem[];
  editable?: boolean;
  onZonesChange?: (zones: VastuZoneItem[]) => void;
}

const THEME_STYLES: Record<
  VastuZoneItem["theme"],
  { fill: string; titleColor: string; subColor: string }
> = {
  slate: { fill: "#f8fafc", titleColor: "#1e293b", subColor: "#64748b" },
  blue: { fill: "#eff6ff", titleColor: "#1e3a8a", subColor: "#3b82f6" },
  emerald: { fill: "#ecfdf5", titleColor: "#065f46", subColor: "#059669" },
  amber: { fill: "#fefce8", titleColor: "#854d0e", subColor: "#a16207" },
  orange: { fill: "#fff7ed", titleColor: "#9a3412", subColor: "#c2410c" },
  rose: { fill: "#fff1f2", titleColor: "#9f1239", subColor: "#e11d48" },
};

export function getDefaultVastuZones(opts: {
  facing: string;
  bedrooms: number;
  halls: number;
  otherRooms: string[];
  carpetAreaSqft: number;
  kitchenZone?: string;
  masterSuite?: string;
}): VastuZoneItem[] {
  return [
    {
      id: "nw",
      direction: "NW",
      label: opts.bedrooms >= 2 ? "BEDROOM 2 (NW)" : "GUEST / STUDY (NW)",
      subtitle: "Vayu Zone • Ventilation",
      theme: "slate",
    },
    {
      id: "n",
      direction: "NORTH / NE",
      label: opts.halls > 1 ? `LIVING HALLS (${opts.halls})` : "LIVING HALL (N)",
      subtitle: "Ishanya Light & Positive Flow",
      theme: "blue",
    },
    {
      id: "ne",
      direction: "EAST / NE",
      label: opts.otherRooms.includes("Pooja Room")
        ? "POOJA & ENTRY (NE)"
        : "MAIN ENTRY (E / NE)",
      subtitle: `${opts.facing} Facing Entrance`,
      theme: "emerald",
    },
    {
      id: "sw",
      direction: "SW",
      label: "MASTER BEDROOM (SW)",
      subtitle: opts.masterSuite || "South-West (Nairuti)",
      theme: "amber",
    },
    {
      id: "s",
      direction: "SOUTH / CENTER",
      label: "DINING & UTILITY",
      subtitle:
        opts.otherRooms.length > 0
          ? opts.otherRooms.slice(0, 2).join(" • ")
          : `Carpet: ${opts.carpetAreaSqft} sq.ft`,
      theme: "slate",
    },
    {
      id: "se",
      direction: "SE",
      label: "KITCHEN (SE)",
      subtitle: opts.kitchenZone || "South-East (Agni Corner)",
      theme: "orange",
    },
  ];
}

const ZONE_COORDS = [
  { x: 32, y: 84, w: 220, h: 148 },
  { x: 252, y: 84, w: 256, h: 148 },
  { x: 508, y: 84, w: 216, h: 148 },
  { x: 32, y: 232, w: 220, h: 172 },
  { x: 252, y: 232, w: 256, h: 172 },
  { x: 508, y: 232, w: 216, h: 172 },
];

export function VastuFloorPlanSvg({
  title,
  facing,
  bedrooms,
  halls,
  otherRooms,
  carpetAreaSqft,
  superBuiltupSqft,
  vastuScore = 100,
  kitchenZone = "South-East (Agni)",
  masterSuite = "South-West (Nairuti)",
  zones,
  editable = false,
  onZonesChange,
}: VastuFloorPlanSvgProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(editable ? 0 : null);

  const activeZones =
    zones && zones.length === 6
      ? zones
      : getDefaultVastuZones({
          facing,
          bedrooms,
          halls,
          otherRooms,
          carpetAreaSqft,
          kitchenZone,
          masterSuite,
        });

  const sqYards = Math.round(superBuiltupSqft / 9);

  const updateZone = (idx: number, patch: Partial<VastuZoneItem>) => {
    if (!onZonesChange) return;
    const next = activeZones.map((z, i) => (i === idx ? { ...z, ...patch } : z));
    onZonesChange(next);
  };

  return (
    <div className="space-y-2.5">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <svg viewBox="0 0 760 440" className="h-auto w-full bg-slate-50">
          <rect
            x="16"
            y="16"
            width="728"
            height="408"
            rx="10"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="2"
          />

          <text x="32" y="44" fontSize="15" fontWeight="700" fill="#0f172a">
            {title || "Property"} — Vastu &amp; Floor Plan Drawing
          </text>
          <text x="32" y="63" fontSize="11" fill="#475569">
            {bedrooms} Bed • {halls} Hall • {sqYards} Sq.Yd ({superBuiltupSqft} sq.ft) • {facing} Facing • Vastu: {vastuScore}%
          </text>

          {/* Compass */}
          <circle cx="705" cy="48" r="20" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="705" y="39" textAnchor="middle" fontSize="9" fontWeight="700" fill="#dc2626">
            N
          </text>
          <text x="705" y="63" textAnchor="middle" fontSize="8" fill="#64748b">
            S
          </text>
          <text x="692" y="51" textAnchor="middle" fontSize="8" fill="#64748b">
            W
          </text>
          <text x="718" y="51" textAnchor="middle" fontSize="8" fill="#64748b">
            E
          </text>

          {/* 6 Interactive Vastu Zones */}
          {activeZones.map((zone, idx) => {
            const box = ZONE_COORDS[idx];
            const style = THEME_STYLES[zone.theme] || THEME_STYLES.slate;
            const isSelected = editable && selectedIdx === idx;
            return (
              <g
                key={zone.id}
                onClick={() => editable && setSelectedIdx(idx)}
                style={{ cursor: editable ? "pointer" : "default" }}
              >
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  fill={style.fill}
                  stroke={isSelected ? "#2563eb" : "#1e293b"}
                  strokeWidth={isSelected ? "3.5" : "2"}
                />
                <text
                  x={box.x + box.w / 2}
                  y={box.y + box.h / 2 - 6}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="700"
                  fill={style.titleColor}
                >
                  {zone.label}
                </text>
                <text
                  x={box.x + box.w / 2}
                  y={box.y + box.h / 2 + 14}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={style.subColor}
                >
                  {zone.subtitle}
                </text>
                {editable && (
                  <text
                    x={box.x + 8}
                    y={box.y + 16}
                    fontSize="9"
                    fontWeight="600"
                    fill="#64748b"
                  >
                    {zone.direction} (click to edit)
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Inline Zone Editor when editable */}
      {editable && selectedIdx !== null && activeZones[selectedIdx] && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-blue-950">
              Editing Zone: {activeZones[selectedIdx].direction}
            </span>
            <button
              type="button"
              onClick={() =>
                onZonesChange?.(
                  getDefaultVastuZones({
                    facing,
                    bedrooms,
                    halls,
                    otherRooms,
                    carpetAreaSqft,
                    kitchenZone,
                    masterSuite,
                  })
                )
              }
              className="text-[11px] font-semibold text-blue-700 hover:underline"
            >
              Reset Diagram to Defaults
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={activeZones[selectedIdx].label}
              onChange={(e) => updateZone(selectedIdx, { label: e.target.value })}
              placeholder="Room Label (e.g. MASTER BEDROOM)"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
            />
            <input
              type="text"
              value={activeZones[selectedIdx].subtitle}
              onChange={(e) => updateZone(selectedIdx, { subtitle: e.target.value })}
              placeholder="Dimensions / Vastu Note (e.g. 14' x 12')"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <select
              value={activeZones[selectedIdx].theme}
              onChange={(e) =>
                updateZone(selectedIdx, {
                  theme: e.target.value as VastuZoneItem["theme"],
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="amber">Amber (Bedroom)</option>
              <option value="blue">Blue (Living Hall)</option>
              <option value="emerald">Emerald (Entry / Pooja)</option>
              <option value="orange">Orange (Kitchen)</option>
              <option value="slate">Slate (Dining / Utility)</option>
              <option value="rose">Rose (Highlight)</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
