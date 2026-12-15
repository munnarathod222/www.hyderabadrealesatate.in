"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Compass,
  Eye,
  Maximize2,
  Pause,
  Play,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import type { PropertyItem, UnitItem } from "@/types/propmart";

interface UnitSimulatorModalProps {
  unit: UnitItem | null;
  property: PropertyItem;
  onClose: () => void;
}

function getDirectionLabel(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}

// Hyderabad (17.385° N) approximate solar azimuth & altitude for hour 6..18.5
function getSolarPosition(hour: number) {
  const clamped = Math.max(6, Math.min(18.5, hour));
  const progress = (clamped - 6) / 12.5; // 0 = sunrise (East ~90°), 1 = sunset (West ~270°)
  const azimuth = 90 + progress * 180; // 90° -> 180° (South) -> 270°
  const altitude = Math.round(Math.sin(progress * Math.PI) * 74); // max ~74° at solar noon
  return { azimuth: Math.round(azimuth), altitude };
}

export function UnitSimulatorModal({ unit, property, onClose }: UnitSimulatorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [hour, setHour] = useState(8.5); // 8:30 AM default
  const [yaw, setYaw] = useState(unit?.compassBearing ?? 90);
  const [pitch, setPitch] = useState(0);
  const [fov, setFov] = useState(75);
  const [autoRotate, setAutoRotate] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [imgLoaded, setImgLoaded] = useState(false);

  const galleryFallback = property.media.find((m) => m.mediaType === "image")?.url || null;
  const activePanorama = property.panoramaUrl || galleryFallback;

  useEffect(() => {
    if (!activePanorama) {
      setImgLoaded(false);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.onerror = () => {
      imgRef.current = null;
      setImgLoaded(false);
    };
    img.src = activePanorama;
  }, [activePanorama]);

  // Auto-rotate animation
  useEffect(() => {
    if (!autoRotate || !imgLoaded) return;
    let raf = 0;
    const tick = () => {
      setYaw((prev) => (prev + 0.25) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoRotate, imgLoaded]);

  // Render spherical equirectangular projection onto Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.width;
    const ih = img.height;

    // Draw panoramic slice with perspective-like vertical/horizontal mapping
    ctx.clearRect(0, 0, cw, ch);

    const viewWidthFrac = fov / 360;
    const srcW = iw * viewWidthFrac;
    const normYaw = ((yaw % 360) + 360) % 360;
    const srcX = (normYaw / 360) * iw;

    const pitchFrac = Math.max(-0.25, Math.min(0.25, pitch / 180));
    const srcH = ih * (fov / 110);
    const srcY = Math.max(0, Math.min(ih - srcH, (ih - srcH) / 2 - pitchFrac * ih));

    if (srcX + srcW <= iw) {
      ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, cw, ch);
    } else {
      const firstW = iw - srcX;
      const firstCanvasW = (firstW / srcW) * cw;
      ctx.drawImage(img, srcX, srcY, firstW, srcH, 0, 0, firstCanvasW, ch);
      ctx.drawImage(img, 0, srcY, srcW - firstW, srcH, firstCanvasW, 0, cw - firstCanvasW, ch);
    }
  }, [yaw, pitch, fov, imgLoaded]);

  if (!unit) return null;

  const vDetails = unit.vastuDetails || property.vastuDetails || {};
  const vastuScore = vDetails.score ?? unit.vastuScore;
  const vastuNotes = vDetails.notes || unit.vastuNotes;
  const mainEntrance = vDetails.mainEntrance || `${unit.facing} Facing`;
  const kitchenZone = vDetails.kitchenZone;
  const masterSuite = vDetails.masterSuite;

  const solar = getSolarPosition(hour);
  const angleDiff = Math.abs(((unit.compassBearing - solar.azimuth + 540) % 360) - 180);
  const directLightPct =
    solar.altitude <= 2
      ? 0
      : Math.max(15, Math.round((1 - angleDiff / 180) * 85 + (solar.altitude / 75) * 15));

  const formatHour = (h: number) => {
    const hrs = Math.floor(h);
    const mins = Math.round((h - hrs) * 60);
    const ampm = hrs >= 12 ? "PM" : "AM";
    const h12 = hrs > 12 ? hrs - 12 : hrs === 0 ? 12 : hrs;
    return `${h12}:${String(mins).padStart(2, "0")} ${ampm}`;
  };

  // Shadow vector opposite to sun azimuth
  const shadowAngleRad = (((solar.azimuth + 180) % 360) - 90) * (Math.PI / 180);
  const shadowLen = Math.max(10, Math.round((90 - solar.altitude) * 0.55));
  const sx = Math.round(Math.cos(shadowAngleRad) * shadowLen);
  const sy = Math.round(Math.sin(shadowAngleRad) * shadowLen);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {unit.unitNumber} • 360° Panorama, Sun-Path &amp; Vastu Simulator
            </h3>
            <p className="text-xs text-slate-500">
              {unit.towerOrPhase} • {unit.facing} Facing ({unit.compassBearing}°) •{" "}
              <strong className="text-slate-900">{formatINR(unit.price)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* 360° Interactive Viewer */}
          <div ref={containerRef} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                <Eye className="h-4 w-4 text-blue-600" />
                {property.panoramaUrl ? "360° Equirectangular Drone / Balcony View" : "Property View (Drag to Pan & Zoom)"}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {getDirectionLabel(yaw)} • {Math.round(((yaw % 360) + 360) % 360)}°
                </span>
                <button
                  type="button"
                  onClick={() => setAutoRotate(!autoRotate)}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-semibold hover:bg-slate-50"
                >
                  {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {autoRotate ? "Pause" : "Auto-Pan"}
                </button>
                <button
                  type="button"
                  onClick={() => setFov((f) => Math.max(40, f - 10))}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFov((f) => Math.min(110, f + 10))}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => containerRef.current?.requestFullscreen?.()}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                  title="Fullscreen"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {activePanorama ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                <canvas
                  ref={canvasRef}
                  width={760}
                  height={280}
                  onMouseDown={(e) => {
                    setAutoRotate(false);
                    setDragging(true);
                    setLastPos({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseMove={(e) => {
                    if (!dragging) return;
                    const dx = e.clientX - lastPos.x;
                    const dy = e.clientY - lastPos.y;
                    setLastPos({ x: e.clientX, y: e.clientY });
                    setYaw((prev) => prev - dx * 0.35);
                    setPitch((prev) => Math.max(-35, Math.min(35, prev + dy * 0.25)));
                  }}
                  onMouseUp={() => setDragging(false)}
                  onMouseLeave={() => setDragging(false)}
                  onWheel={(e) => {
                    e.preventDefault();
                    setFov((f) => Math.max(40, Math.min(110, f + (e.deltaY > 0 ? 5 : -5))));
                  }}
                  className="h-56 w-full cursor-grab active:cursor-grabbing"
                />
                <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-slate-950/75 px-2.5 py-1 text-[10px] font-medium text-slate-200">
                  Drag to rotate • Scroll to zoom ({Math.round(fov)}° FOV)
                </div>
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
                No 360° panorama or gallery photo uploaded for this property yet.
              </div>
            )}
          </div>

          {/* Sun-Path & Shadow Simulator + Vastu Purusha Scorecard */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Hourly Sun-Path & Shadow Simulator */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Hyderabad Sun-Path &amp; Shadow Simulator
                </span>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                  {formatHour(hour)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setHour(7.5)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold hover:bg-amber-50"
                >
                  <Sunrise className="h-3 w-3 text-amber-500" /> 7:30 AM
                </button>
                <button
                  type="button"
                  onClick={() => setHour(12.25)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold hover:bg-amber-50"
                >
                  <Sun className="h-3 w-3 text-amber-600" /> Noon
                </button>
                <button
                  type="button"
                  onClick={() => setHour(17.25)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold hover:bg-amber-50"
                >
                  <Sunset className="h-3 w-3 text-orange-600" /> 5:15 PM
                </button>
              </div>

              <input
                type="range"
                min={6}
                max={18.5}
                step={0.25}
                value={hour}
                onChange={(e) => setHour(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-amber-500"
              />

              <div className="flex items-center gap-4 pt-1">
                <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0">
                  {/* Compass Ring */}
                  <circle cx="60" cy="60" r="52" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                  <text x="60" y="16" textAnchor="middle" fontSize="8" fontWeight="700" fill="#dc2626">
                    N
                  </text>
                  <text x="60" y="110" textAnchor="middle" fontSize="8" fill="#64748b">
                    S
                  </text>
                  <text x="14" y="63" textAnchor="middle" fontSize="8" fill="#64748b">
                    W
                  </text>
                  <text x="106" y="63" textAnchor="middle" fontSize="8" fill="#64748b">
                    E
                  </text>

                  {/* Cast Shadow Polygon */}
                  <rect
                    x={48 + sx * 0.45}
                    y={48 + sy * 0.45}
                    width="24"
                    height="24"
                    rx="3"
                    fill="rgba(15, 23, 42, 0.18)"
                  />

                  {/* Unit Footprint */}
                  <rect
                    x="48"
                    y="48"
                    width="24"
                    height="24"
                    rx="3"
                    fill="#eff6ff"
                    stroke="#1e40af"
                    strokeWidth="2"
                  />
                  {/* Facing Indicator */}
                  <circle
                    cx={60 + Math.cos(((unit.compassBearing - 90) * Math.PI) / 180) * 16}
                    cy={60 + Math.sin(((unit.compassBearing - 90) * Math.PI) / 180) * 16}
                    r="3"
                    fill="#2563eb"
                  />

                  {/* Sun Position */}
                  <circle
                    cx={60 + Math.cos(((solar.azimuth - 90) * Math.PI) / 180) * 42}
                    cy={60 + Math.sin(((solar.azimuth - 90) * Math.PI) / 180) * 42}
                    r="7"
                    fill="#f59e0b"
                    stroke="#fef3c7"
                    strokeWidth="3"
                  />
                </svg>

                <div className="space-y-1 text-xs">
                  <div className="font-bold text-slate-900">
                    Azimuth: {solar.azimuth}° ({getDirectionLabel(solar.azimuth)})
                  </div>
                  <div className="text-slate-600">
                    Solar Altitude: <strong>{solar.altitude}°</strong>
                  </div>
                  <div className="text-slate-600">
                    Direct Natural Light:{" "}
                    <strong className="text-amber-700">{directLightPct}%</strong>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {directLightPct >= 70
                      ? "Bright direct daylight on primary facade."
                      : "Diffused ambient light with low heat gain."}
                  </div>
                </div>
              </div>
            </div>

            {/* Vastu Compliance Scorecard */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Vastu Purusha Scorecard
                </span>
                <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-xs font-extrabold text-white">
                  {vastuScore}%
                </span>
              </div>

              <p className="text-xs font-semibold text-emerald-950">{vastuNotes}</p>

              <div className="space-y-1.5 rounded-lg border border-emerald-200 bg-white/80 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Main Entrance</span>
                  <span className="font-bold text-slate-900">{mainEntrance}</span>
                </div>
                {kitchenZone && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kitchen Zone</span>
                    <span className="font-bold text-slate-900">{kitchenZone}</span>
                  </div>
                )}
                {masterSuite && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Master Bedroom</span>
                    <span className="font-bold text-slate-900">{masterSuite}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Compass Orientation</span>
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                    <Compass className="h-3.5 w-3.5 text-emerald-600" />
                    {unit.facing} ({unit.compassBearing}°)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
