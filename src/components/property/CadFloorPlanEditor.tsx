"use client";

import React, { useRef, useState } from "react";
import {
  DoorOpen,
  Eraser,
  Minus,
  MousePointer2,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import type { CadDrawing, CadRoom, CadSymbol, CadWall } from "@/types/propmart";

interface CadFloorPlanEditorProps {
  title: string;
  facing: string;
  superBuiltupSqft: number;
  vastuScore?: number;
  drawing?: CadDrawing;
  editable?: boolean;
  onChange?: (drawing: CadDrawing) => void;
}

const GRID = 20; // 20px = 2 ft
const CANVAS_W = 760;
const CANVAS_H = 440;

const THEME_FILLS: Record<CadRoom["theme"], { fill: string; text: string }> = {
  amber: { fill: "#fefce8", text: "#854d0e" },
  blue: { fill: "#eff6ff", text: "#1e3a8a" },
  emerald: { fill: "#ecfdf5", text: "#065f46" },
  orange: { fill: "#fff7ed", text: "#9a3412" },
  slate: { fill: "#f8fafc", text: "#1e293b" },
  rose: { fill: "#fff1f2", text: "#9f1239" },
};

export function getInitialCadTemplate(): CadDrawing {
  return {
    rooms: [
      { id: "r1", x: 60, y: 80, w: 200, h: 140, label: "BEDROOM 2", theme: "slate" },
      { id: "r2", x: 260, y: 80, w: 240, h: 140, label: "LIVING HALL", theme: "blue" },
      { id: "r3", x: 500, y: 80, w: 200, h: 140, label: "POOJA & ENTRY", theme: "emerald" },
      { id: "r4", x: 60, y: 220, w: 200, h: 160, label: "MASTER BEDROOM", theme: "amber" },
      { id: "r5", x: 260, y: 220, w: 240, h: 160, label: "DINING", theme: "slate" },
      { id: "r6", x: 500, y: 220, w: 200, h: 160, label: "KITCHEN", theme: "orange" },
    ],
    walls: [],
    symbols: [{ id: "s1", x: 700, y: 150, kind: "entry", rotation: 0 }],
  };
}

function snap(val: number): number {
  return Math.round(val / GRID) * GRID;
}

function pxToFt(px: number): number {
  return Math.max(2, Math.round((px / GRID) * 2));
}

export function CadFloorPlanEditor({
  title,
  facing,
  superBuiltupSqft,
  vastuScore = 100,
  drawing,
  editable = false,
  onChange,
}: CadFloorPlanEditorProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activeDrawing: CadDrawing = drawing ?? getInitialCadTemplate();

  const [tool, setTool] = useState<"select" | "room" | "wall" | "door" | "window" | "entry">(
    editable ? "room" : "select"
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [history, setHistory] = useState<CadDrawing[]>([]);

  // Dragging state
  const [draftRoom, setDraftRoom] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null
  );
  const [draftWall, setDraftWall] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(
    null
  );
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [movingRoom, setMovingRoom] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
    mode: "move" | "resize";
  } | null>(null);

  const commit = (next: CadDrawing) => {
    setHistory((h) => [...h.slice(-15), activeDrawing]);
    onChange?.(next);
  };

  const getSvgCoords = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      x: snap((e.clientX - rect.left) * scaleX),
      y: snap((e.clientY - rect.top) * scaleY),
    };
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable) return;
    const pt = getSvgCoords(e);

    if (tool === "room") {
      setDragStart(pt);
      setDraftRoom({ x: pt.x, y: pt.y, w: GRID, h: GRID });
    } else if (tool === "wall") {
      setDragStart(pt);
      setDraftWall({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
    } else if (tool === "door" || tool === "window" || tool === "entry") {
      const sym: CadSymbol = {
        id: "sym-" + Date.now(),
        x: pt.x,
        y: pt.y,
        kind: tool,
        rotation: 0,
      };
      commit({ ...activeDrawing, symbols: [...activeDrawing.symbols, sym] });
    } else if (tool === "select") {
      setSelectedRoomId(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable) return;
    const pt = getSvgCoords(e);

    if (tool === "room" && dragStart) {
      setDraftRoom({
        x: Math.min(dragStart.x, pt.x),
        y: Math.min(dragStart.y, pt.y),
        w: Math.max(GRID, Math.abs(pt.x - dragStart.x)),
        h: Math.max(GRID, Math.abs(pt.y - dragStart.y)),
      });
    } else if (tool === "wall" && dragStart) {
      setDraftWall({
        x1: dragStart.x,
        y1: dragStart.y,
        x2: pt.x,
        y2: pt.y,
      });
    } else if (movingRoom && onChange) {
      const nextRooms = activeDrawing.rooms.map((r) => {
        if (r.id !== movingRoom.id) return r;
        if (movingRoom.mode === "move") {
          return {
            ...r,
            x: Math.max(20, Math.min(CANVAS_W - r.w - 20, pt.x - movingRoom.offsetX)),
            y: Math.max(60, Math.min(CANVAS_H - r.h - 20, pt.y - movingRoom.offsetY)),
          };
        } else {
          return {
            ...r,
            w: Math.max(GRID * 2, pt.x - r.x),
            h: Math.max(GRID * 2, pt.y - r.y),
          };
        }
      });
      onChange({ ...activeDrawing, rooms: nextRooms });
    }
  };

  const handleMouseUp = () => {
    if (!editable) return;
    if (tool === "room" && draftRoom && draftRoom.w >= GRID * 2 && draftRoom.h >= GRID * 2) {
      const newRoom: CadRoom = {
        id: "rm-" + Date.now(),
        ...draftRoom,
        label: `ROOM ${activeDrawing.rooms.length + 1}`,
        theme: "slate",
      };
      commit({ ...activeDrawing, rooms: [...activeDrawing.rooms, newRoom] });
      setSelectedRoomId(newRoom.id);
      setTool("select");
    } else if (
      tool === "wall" &&
      draftWall &&
      (draftWall.x1 !== draftWall.x2 || draftWall.y1 !== draftWall.y2)
    ) {
      const newWall: CadWall = { id: "wl-" + Date.now(), ...draftWall };
      commit({ ...activeDrawing, walls: [...activeDrawing.walls, newWall] });
    }
    setDragStart(null);
    setDraftRoom(null);
    setDraftWall(null);
    setMovingRoom(null);
  };

  const selectedRoom = activeDrawing.rooms.find((r) => r.id === selectedRoomId) || null;
  const sqYards = Math.round(superBuiltupSqft / 9);

  return (
    <div className="space-y-2.5">
      {/* Civil Engineer CAD Toolbar */}
      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setTool("room")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ${
                tool === "room" ? "bg-[#0f172a] text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              Draw Room
            </button>
            <button
              type="button"
              onClick={() => setTool("select")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ${
                tool === "select" ? "bg-[#0f172a] text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5" />
              Move / Resize
            </button>
            <button
              type="button"
              onClick={() => setTool("wall")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ${
                tool === "wall" ? "bg-[#0f172a] text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              <Minus className="h-3.5 w-3.5" />
              Draw Wall
            </button>
            <button
              type="button"
              onClick={() => setTool("door")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ${
                tool === "door" ? "bg-[#0f172a] text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              <DoorOpen className="h-3.5 w-3.5" />
              Door
            </button>
            <button
              type="button"
              onClick={() => setTool("entry")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ${
                tool === "entry" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              Main Entry
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (history.length > 0 && onChange) {
                  const prev = history[history.length - 1];
                  setHistory((h) => h.slice(0, -1));
                  onChange(prev);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => commit({ rooms: [], walls: [], symbols: [] })}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 font-semibold text-red-700 hover:bg-red-100"
            >
              <Eraser className="h-3.5 w-3.5" />
              Blank Canvas
            </button>
            <button
              type="button"
              onClick={() => commit(getInitialCadTemplate())}
              className="rounded-lg border border-slate-200 px-2 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Vastu Template
            </button>
          </div>
        </div>
      )}

      {/* CAD Blueprint SVG Canvas */}
      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className={`h-auto w-full select-none ${
            editable && tool !== "select" ? "cursor-crosshair" : "cursor-default"
          }`}
        >
          <defs>
            <pattern id="cad-grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
              <path
                d={`M ${GRID} 0 L 0 0 0 ${GRID}`}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>

          {/* Blueprint Grid */}
          <rect width={CANVAS_W} height={CANVAS_H} fill="url(#cad-grid)" />

          {/* Header Bar */}
          <rect x="0" y="0" width={CANVAS_W} height="56" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <text x="20" y="26" fontSize="14" fontWeight="700" fill="#0f172a">
            {title || "Floor Plan"} — CAD &amp; Vastu Blueprint (1 Grid = 2 ft)
          </text>
          <text x="20" y="44" fontSize="11" fill="#475569">
            {sqYards} Sq.Yd ({superBuiltupSqft} sq.ft) • {facing} Facing • Vastu: {vastuScore}%
          </text>

          {/* Vastu Compass */}
          <circle cx="722" cy="28" r="19" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="722" y="19" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#dc2626">
            N
          </text>
          <text x="722" y="42" textAnchor="middle" fontSize="7.5" fill="#64748b">
            S
          </text>
          <text x="710" y="31" textAnchor="middle" fontSize="7.5" fill="#64748b">
            W
          </text>
          <text x="734" y="31" textAnchor="middle" fontSize="7.5" fill="#64748b">
            E
          </text>

          {/* Drawn Rooms */}
          {activeDrawing.rooms.map((r) => {
            const st = THEME_FILLS[r.theme] || THEME_FILLS.slate;
            const isSel = editable && selectedRoomId === r.id;
            return (
              <g
                key={r.id}
                onMouseDown={(e) => {
                  if (!editable || tool !== "select") return;
                  e.stopPropagation();
                  setSelectedRoomId(r.id);
                  const pt = getSvgCoords(e as unknown as React.MouseEvent<SVGSVGElement>);
                  setMovingRoom({
                    id: r.id,
                    offsetX: pt.x - r.x,
                    offsetY: pt.y - r.y,
                    mode: "move",
                  });
                }}
                style={{ cursor: editable && tool === "select" ? "move" : "inherit" }}
              >
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  fill={st.fill}
                  stroke={isSel ? "#2563eb" : "#0f172a"}
                  strokeWidth={isSel ? "3" : "2.5"}
                />
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 - 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={st.text}
                >
                  {r.label}
                </text>
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 13}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#475569"
                >
                  {pxToFt(r.w)}&apos; × {pxToFt(r.h)}&apos;
                </text>

                {/* Resize Handle */}
                {isSel && (
                  <rect
                    x={r.x + r.w - 10}
                    y={r.y + r.h - 10}
                    width="10"
                    height="10"
                    fill="#2563eb"
                    style={{ cursor: "nwse-resize" }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setMovingRoom({
                        id: r.id,
                        offsetX: 0,
                        offsetY: 0,
                        mode: "resize",
                      });
                    }}
                  />
                )}
              </g>
            );
          })}

          {/* Drawn Walls */}
          {activeDrawing.walls.map((w) => (
            <line
              key={w.id}
              x1={w.x1}
              y1={w.y1}
              x2={w.x2}
              y2={w.y2}
              stroke="#0f172a"
              strokeWidth="4"
              strokeLinecap="square"
            />
          ))}

          {/* Architectural Symbols (Doors / Main Entry) */}
          {activeDrawing.symbols.map((s) => (
            <g key={s.id} transform={`translate(${s.x}, ${s.y})`}>
              {s.kind === "entry" ? (
                <>
                  <rect x="-24" y="-8" width="48" height="16" rx="4" fill="#10b981" />
                  <text y="3" textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">
                    ENTRY
                  </text>
                </>
              ) : (
                <path d="M -12 0 A 12 12 0 0 1 0 -12 L 0 0 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
              )}
            </g>
          ))}

          {/* Live Draft Previews */}
          {draftRoom && (
            <rect
              x={draftRoom.x}
              y={draftRoom.y}
              width={draftRoom.w}
              height={draftRoom.h}
              fill="rgba(37, 99, 235, 0.12)"
              stroke="#2563eb"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
          )}
          {draftWall && (
            <line
              x1={draftWall.x1}
              y1={draftWall.y1}
              x2={draftWall.x2}
              y2={draftWall.y2}
              stroke="#2563eb"
              strokeWidth="4"
              strokeDasharray="5 3"
            />
          )}
        </svg>
      </div>

      {/* Selected Room Properties Bar */}
      {editable && selectedRoom && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-xs">
          <span className="font-bold text-blue-950">
            Selected ({pxToFt(selectedRoom.w)}&apos; × {pxToFt(selectedRoom.h)}&apos;):
          </span>
          <input
            type="text"
            value={selectedRoom.label}
            onChange={(e) => {
              const next = activeDrawing.rooms.map((r) =>
                r.id === selectedRoom.id ? { ...r, label: e.target.value } : r
              );
              onChange?.({ ...activeDrawing, rooms: next });
            }}
            placeholder="Room Name"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
          />
          <select
            value={selectedRoom.theme}
            onChange={(e) => {
              const next = activeDrawing.rooms.map((r) =>
                r.id === selectedRoom.id
                  ? { ...r, theme: e.target.value as CadRoom["theme"] }
                  : r
              );
              onChange?.({ ...activeDrawing, rooms: next });
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
          >
            <option value="amber">Amber (Bedroom)</option>
            <option value="blue">Blue (Hall / Living)</option>
            <option value="emerald">Emerald (Pooja / Entry)</option>
            <option value="orange">Orange (Kitchen)</option>
            <option value="slate">Slate (Bath / Utility)</option>
            <option value="rose">Rose (Highlight)</option>
          </select>
          <button
            type="button"
            onClick={() => {
              commit({
                ...activeDrawing,
                rooms: activeDrawing.rooms.filter((r) => r.id !== selectedRoom.id),
              });
              setSelectedRoomId(null);
            }}
            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white hover:bg-red-700"
          >
            <Trash2 className="h-3 w-3" />
            Delete Room
          </button>
        </div>
      )}
    </div>
  );
}
