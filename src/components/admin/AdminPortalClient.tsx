"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Grid3X3,
  LayoutDashboard,
  Plus,
  Upload,
  Zap,
} from "lucide-react";
import { formatINR, formatNumberIN } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";
import type { LeadItem, PropertyItem, UnitItem } from "@/types/propmart";

interface AdminPortalClientProps {
  user: SessionUser;
  initialProperties: PropertyItem[];
  initialUnits: UnitItem[];
  initialLeads: LeadItem[];
  initialTab?: string;
}

interface AnalyticsData {
  kpis: {
    activeLeads: number;
    siteVisitsThisWeek: number;
    totalPipelineValue: number;
    closedWonValue: number;
    conversionRate: number;
  };
  bySource: { source: string; leads: number; revenue: number }[];
  agentStats: {
    id: string;
    name: string;
    totalLeads: number;
    siteVisits: number;
    closedWon: number;
    conversionRate: number;
  }[];
  topProperties: {
    id: string;
    title: string;
    locality: string;
    viewsToday: number;
    comparedCount: number;
    availableUnits: number;
  }[];
}

export function AdminPortalClient({
  user,
  initialProperties,
  initialUnits,
  initialLeads,
  initialTab = "matrix",
}: AdminPortalClientProps) {
  const [activeTab, setActiveTab] = useState<"matrix" | "properties" | "analytics">(
    initialTab === "analytics"
      ? "analytics"
      : initialTab === "properties"
      ? "properties"
      : "matrix"
  );
  const [propertiesList, setPropertiesList] = useState<PropertyItem[]>(initialProperties);
  const [unitsList, setUnitsList] = useState<UnitItem[]>(initialUnits);
  const [selectedPropId, setSelectedPropId] = useState<string>(initialProperties[0]?.id ?? "");
  const [editingUnit, setEditingUnit] = useState<UnitItem | null>(null);
  const [blockLeadId, setBlockLeadId] = useState<string>(initialLeads[0]?.id ?? "");
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  // Property & Media Manager state
  const [dealTitle, setDealTitle] = useState("");
  const [priceDrop, setPriceDrop] = useState("0");
  const [mediaType, setMediaType] = useState<"image" | "floor_plan" | "video" | "brochure_pdf">("image");
  const [uploading, setUploading] = useState(false);

  // New Property Modal
  const [showNewProp, setShowNewProp] = useState(false);
  const [newProp, setNewProp] = useState({
    title: "",
    developerName: "Prestige Group",
    propertyType: "apartment",
    locality: "Gachibowli",
    basePrice: "15000000",
    pricePerSqft: "9000",
    carpetAreaSqft: "1300",
    superBuiltupSqft: "1650",
    bhkConfig: "3 BHK Luxury Apartment",
    reraId: "P02400008899",
  });

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setAnalytics(data);
      });
  }, []);

  const selectedProp = propertiesList.find((p) => p.id === selectedPropId);
  const propUnits = unitsList.filter((u) => u.propertyId === selectedPropId);
  const floors = Array.from(new Set(propUnits.map((u) => u.floorOrRow))).sort((a, b) => b - a);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3500);
  };

  const handleUnitUpdate = async (
    unit: UnitItem,
    newStatus: "available" | "blocked" | "sold"
  ) => {
    const res = await fetch(`/api/units/${unit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: newStatus,
        blockedByLeadId: newStatus === "blocked" ? blockLeadId || null : null,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setUnitsList((prev) => prev.map((u) => (u.id === unit.id ? data.unit : u)));
      if (data.property) {
        setPropertiesList((prev) =>
          prev.map((p) =>
            p.id === data.property.id
              ? {
                  ...p,
                  availableUnitsCount: data.property.availableUnitsCount,
                  totalUnitsCount: data.property.totalUnitsCount,
                }
              : p
          )
        );
      }
      setEditingUnit(null);
      showToast(
        `Unit ${unit.unitNumber} marked ${newStatus.toUpperCase()} — Storefront inventory synced!`
      );
    }
  };

  const handleUpdateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp) return;
    const res = await fetch(`/api/properties/${selectedProp.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        flashDealTitle: dealTitle || null,
        flashDealExpiresAt: dealTitle
          ? new Date(Date.now() + 6 * 3600 * 1000).toISOString()
          : null,
        priceDropAmount: Number(priceDrop || 0),
      }),
    });
    if (res.ok) {
      const { property } = await res.json();
      setPropertiesList((prev) =>
        prev.map((p) => (p.id === property.id ? { ...p, ...property } : p))
      );
      showToast("Flash Deal & Price Drop updated on storefront!");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProp) return;
    setUploading(true);
    try {
      const presignRes = await fetch("/api/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, contentType: file.type }),
      });
      const { uploadUrl, publicUrl, key, storageMode } = await presignRes.json();

      await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });

      await fetch(`/api/properties/${selectedProp.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newMediaUrl: publicUrl,
          newMediaKey: key,
          newMediaType: mediaType,
          newMediaTitle: file.name,
        }),
      });
      showToast(`Uploaded ${file.name} via ${storageMode.toUpperCase()} storage!`);
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newProp,
        media: [
          {
            mediaType: "image",
            url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80",
            title: "Exterior Elevation",
          },
        ],
      }),
    });
    if (res.ok) {
      const { property } = await res.json();
      setPropertiesList((prev) => [...prev, { ...property, media: [] }]);
      setShowNewProp(false);
      showToast(`Created ${property.title}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-[#0f172a] px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f59e0b] text-[#0f172a]"
            >
              <Building2 className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-base font-extrabold">PropMart Admin & Inventory Engine</h1>
              <p className="text-[11px] text-slate-300">
                {user.name} • {user.role.replace("_", " ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/crm"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 font-semibold hover:bg-slate-700"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-[#f59e0b]" />
              CRM Pipeline
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-600 px-3 py-1.5 font-semibold hover:bg-slate-800"
            >
              View Storefront
            </Link>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] gap-6 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className={`inline-flex items-center gap-1.5 border-b-2 py-3 ${
              activeTab === "matrix"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <Grid3X3 className="h-4 w-4" />
            Real-Time Unit Matrix
          </button>
          {user.role === "super_admin" && (
            <button
              type="button"
              onClick={() => setActiveTab("properties")}
              className={`inline-flex items-center gap-1.5 border-b-2 py-3 ${
                activeTab === "properties"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              <Zap className="h-4 w-4" />
              Property & R2/S3 Media Manager
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`inline-flex items-center gap-1.5 border-b-2 py-3 ${
              activeTab === "analytics"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Analytics & Attribution
          </button>
        </div>
      </div>

      {statusToast && (
        <div className="mx-auto mt-4 max-w-[1440px] px-4 sm:px-6">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {statusToast}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1440px] p-4 sm:p-6">
        {/* TAB 1: REAL-TIME UNIT MATRIX */}
        {activeTab === "matrix" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Two-Way Live Unit Inventory Matrix
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any unit tile to toggle Available / Blocked / Sold. Storefront badges update automatically.
                  </p>
                </div>

                <select
                  value={selectedPropId}
                  onChange={(e) => {
                    setSelectedPropId(e.target.value);
                    setEditingUnit(null);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900"
                >
                  {propertiesList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.availableUnitsCount}/{p.totalUnitsCount} Available)
                    </option>
                  ))}
                </select>
              </div>

              {selectedProp && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
                  <span>
                    Tower/Phase: <strong>{propUnits[0]?.towerOrPhase || "Tower A"}</strong>
                  </span>
                  <span className="font-bold text-emerald-700">
                    Live Storefront Count: {selectedProp.availableUnitsCount} Available /{" "}
                    {selectedProp.totalUnitsCount} Total
                  </span>
                </div>
              )}

              <div className="mt-4 space-y-2">
                {floors.map((floor) => (
                  <div key={floor} className="flex items-center gap-3">
                    <span className="w-16 shrink-0 text-xs font-bold text-slate-500">
                      Floor {floor}
                    </span>
                    <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                      {propUnits
                        .filter((u) => u.floorOrRow === floor)
                        .map((u) => {
                          const cls =
                            u.status === "available"
                              ? "bg-emerald-500 text-white hover:bg-emerald-600"
                              : u.status === "blocked"
                              ? "bg-amber-400 text-slate-950 hover:bg-amber-500"
                              : "bg-red-500 text-white hover:bg-red-600";
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => setEditingUnit(u)}
                              className={`rounded-lg px-3 py-2.5 text-center font-mono text-xs font-bold shadow-xs transition ${cls}`}
                            >
                              <div>{u.unitNumber}</div>
                              <div className="text-[10px] font-sans font-semibold uppercase opacity-90">
                                {u.status}
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Unit Action Panel */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
              <h3 className="text-sm font-bold text-slate-900">Unit Inspector & Two-Way Sync</h3>
              {editingUnit ? (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-sm font-extrabold text-slate-900">
                      Unit {editingUnit.unitNumber} ({editingUnit.towerOrPhase})
                    </div>
                    <div className="mt-1 text-slate-600">
                      {editingUnit.unitType} • {editingUnit.facing} Facing
                    </div>
                    <div className="mt-1 font-bold text-slate-900">
                      {formatINR(editingUnit.price)}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Link CRM Lead (when Blocking)
                    </label>
                    <select
                      value={blockLeadId}
                      onChange={(e) => setBlockLeadId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      {initialLeads.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} ({l.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleUnitUpdate(editingUnit, "available")}
                      className="rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Available
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUnitUpdate(editingUnit, "blocked")}
                      className="rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 hover:bg-amber-500"
                    >
                      Block Unit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUnitUpdate(editingUnit, "sold")}
                      className="rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
                    >
                      Mark Sold
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  Select any unit tile on the left to change its status, block it for a CRM lead,
                  or mark it sold.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PROPERTY & MEDIA MANAGER */}
        {activeTab === "properties" && user.role === "super_admin" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Property Deals & Cloudflare R2 / S3 Media Manager
              </h2>
              <button
                type="button"
                onClick={() => setShowNewProp(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Property
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <form
                onSubmit={handleUpdateDeal}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  Configure Flash Deal & Price Drop
                </h3>
                <select
                  value={selectedPropId}
                  onChange={(e) => setSelectedPropId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                >
                  {propertiesList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Flash Deal Title (e.g., Zero Floor Rise • 6h Flash Offer)"
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Price Drop Amount in INR (e.g., 350000)"
                  value={priceDrop}
                  onChange={(e) => setPriceDrop(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#f59e0b] py-2.5 text-xs font-bold text-[#0f172a]"
                >
                  Publish Deal to Storefront
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Upload Property Media (Cloudflare R2 / S3 Presigned)
                </h3>
                <select
                  value={mediaType}
                  onChange={(e) =>
                    setMediaType(e.target.value as "image" | "floor_plan" | "video" | "brochure_pdf")
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                >
                  <option value="image">Gallery Image (JPG/PNG/WebP)</option>
                  <option value="floor_plan">Floor Plan (SVG/PNG/JPG)</option>
                  <option value="video">Drone Walkthrough Video (MP4)</option>
                  <option value="brochure_pdf">Official Brochure (PDF)</option>
                </select>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-blue-500">
                  <Upload className="h-6 w-6 text-slate-400" />
                  <span className="mt-2 text-xs font-semibold text-slate-700">
                    {uploading ? "Uploading via Presigned URL..." : "Click to upload media file"}
                  </span>
                  <input type="file" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ANALYTICS & ATTRIBUTION */}
        {activeTab === "analytics" && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Total Pipeline Value</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {formatINR(analytics.kpis.totalPipelineValue)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Active Leads</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {analytics.kpis.activeLeads}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Site Visits This Week</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {analytics.kpis.siteVisitsThisWeek}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Conversion Rate</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {analytics.kpis.conversionRate}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="mb-4 text-sm font-bold text-slate-900">
                  Leads by Source / UTM Attribution
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.bySource}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="source" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="leads" fill="#0f172a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Site-Visit Conversion Rate by Sales Agent
                </h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2">Agent</th>
                      <th className="py-2">Leads</th>
                      <th className="py-2">Visits</th>
                      <th className="py-2">Won</th>
                      <th className="py-2">Conv %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.agentStats.map((a) => (
                      <tr key={a.id}>
                        <td className="py-2.5 font-bold text-slate-900">{a.name}</td>
                        <td className="py-2.5">{a.totalLeads}</td>
                        <td className="py-2.5">{a.siteVisits}</td>
                        <td className="py-2.5 text-emerald-700 font-bold">{a.closedWon}</td>
                        <td className="py-2.5 font-bold">{a.conversionRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <h3 className="mb-2 mt-5 text-sm font-bold text-slate-900">
                  Most-Viewed & Most-Compared Properties
                </h3>
                <div className="space-y-1.5 text-xs">
                  {analytics.topProperties.map((tp) => (
                    <div
                      key={tp.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-semibold text-slate-900">{tp.title}</span>
                      <span className="text-slate-600">
                        {tp.viewsToday} views • {tp.comparedCount} compares •{" "}
                        {formatNumberIN(tp.availableUnits)} avail
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* New Property Modal */}
      {showNewProp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreateProperty}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">Add New Hyderabad Property</h3>
            <input
              type="text"
              required
              placeholder="Property Title (e.g., Aparna Sarovar Zenith, Nallagandla)"
              value={newProp.title}
              onChange={(e) => setNewProp({ ...newProp, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newProp.propertyType}
                onChange={(e) => setNewProp({ ...newProp, propertyType: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="apartment">Apartment</option>
                <option value="villa">Villa</option>
                <option value="plot">Open Plot</option>
                <option value="commercial">Commercial</option>
              </select>
              <input
                type="text"
                placeholder="Locality"
                value={newProp.locality}
                onChange={(e) => setNewProp({ ...newProp, locality: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Base Price (INR)"
                value={newProp.basePrice}
                onChange={(e) => setNewProp({ ...newProp, basePrice: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="RERA ID"
                value={newProp.reraId}
                onChange={(e) => setNewProp({ ...newProp, reraId: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewProp(false)}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0f172a] py-2 text-xs font-bold text-white"
              >
                Create Property
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
