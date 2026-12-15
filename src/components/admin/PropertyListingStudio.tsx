"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatINR, formatNumberIN } from "@/lib/format";
import { CadFloorPlanEditor, getInitialCadTemplate } from "@/components/property/CadFloorPlanEditor";
import { getDefaultVastuZones } from "@/components/property/VastuFloorPlanSvg";
import type { CadDrawing, CommuteHub, PropertyItem, UnitItem, VastuZoneItem } from "@/types/propmart";

interface PropertyListingStudioProps {
  properties: PropertyItem[];
  agents?: { id: string; name: string; phone: string | null }[];
  onPropertyCreated: (prop: PropertyItem, newUnits: UnitItem[]) => void;
  onPropertyUpdated: (prop: PropertyItem) => void;
  onPropertyDeleted: (id: string) => void;
}

const ALL_AMENITIES = [
  "Clubhouse",
  "Swimming Pool",
  "Power Backup",
  "EV Charging",
  "Gated Security",
  "Loading Dock",
  "Tennis Court",
];

const OTHER_ROOM_OPTIONS = [
  "Pooja Room",
  "Dining Room",
  "Study / Home Office",
  "Utility / Store",
  "Balcony / Sit-out",
  "Car Portico",
];

interface DraftMedia {
  id?: string;
  mediaType: "image" | "floor_plan" | "video" | "brochure_pdf";
  url: string;
  storageKey?: string;
  title: string;
}

function defaultBearingForFacing(facing: string): number {
  if (facing === "North") return 0;
  if (facing === "North-East") return 45;
  if (facing === "West") return 270;
  if (facing === "South") return 180;
  return 90;
}

export function PropertyListingStudio({
  properties,
  agents = [],
  onPropertyCreated,
  onPropertyUpdated,
  onPropertyDeleted,
}: PropertyListingStudioProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    developerName: "",
    propertyType: "independent_house",
    locality: "",
    address: "",
    possessionStatus: "ready_to_move",
    possessionDate: "Ready to Move",
    reraId: "",
    basePrice: "6500000",
    pricePerSqft: "4000",
    carpetAreaSqft: "1300",
    superBuiltupSqft: "1650",
    facing: "East",
    bhkConfig: "2 BHK Independent House",
    bedrooms: "2",
    hallsCount: "1",
    otherRooms: ["Pooja Room", "Dining Room"] as string[],
    bathrooms: "2",
    parkingSlots: "1",
    sqYards: "183",
    monthlyMaintenance: "0",
    jurisdiction: "gram_panchayat",
    carParkingFee: "0",
    clubhouseFee: "0",
    corpusFundPerSqft: "0",
    legalCharges: "25000",
    amenities: ["Gated Security"] as string[],
    highlightsText: "",
    description: "",
    flashDealTitle: "",
    flashDealHours: "6",
    priceDropAmount: "0",
    isTopSeller: false,
    // Inventory mode
    unitMode: "single" as "single" | "matrix",
    singleUnitLabel: "House #1",
    towerOrPhase: "Tower A",
    floors: "3",
    unitsPerFloor: "4",
    // Real Vastu config
    vastuScore: "100",
    compassBearing: "90",
    mainEntrance: "East Facing Main Door",
    kitchenZone: "South-East (Agni Corner)",
    masterSuite: "South-West (Nairuti)",
    vastuNotes: "100% Vastu Compliant Independent House",
    // Real Panorama & Maps
    panoramaUrl: "",
    mapsUrl: "",
    assignedAgentId: "",
  });

  const [commuteHubs, setCommuteHubs] = useState<CommuteHub[]>([]);
  const [hubDraft, setHubDraft] = useState({ hub: "", mins: "15", km: "8" });
  const [vastuZones, setVastuZones] = useState<VastuZoneItem[] | undefined>(undefined);
  const [cadDrawing, setCadDrawing] = useState<CadDrawing>(getInitialCadTemplate());

  const [draftMedia, setDraftMedia] = useState<DraftMedia[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [mediaTypeSelect, setMediaTypeSelect] = useState<DraftMedia["mediaType"]>("image");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const resetForm = () => {
    setForm({
      title: "",
      developerName: "",
      propertyType: "independent_house",
      locality: "",
      address: "",
      possessionStatus: "ready_to_move",
      possessionDate: "Ready to Move",
      reraId: "",
      basePrice: "6500000",
      pricePerSqft: "4000",
      carpetAreaSqft: "1300",
      superBuiltupSqft: "1650",
      facing: "East",
      bhkConfig: "2 BHK Independent House",
      bedrooms: "2",
      hallsCount: "1",
      otherRooms: ["Pooja Room", "Dining Room"],
      bathrooms: "2",
      parkingSlots: "1",
      sqYards: "183",
      monthlyMaintenance: "0",
      jurisdiction: "gram_panchayat",
      carParkingFee: "0",
      clubhouseFee: "0",
      corpusFundPerSqft: "0",
      legalCharges: "25000",
      amenities: ["Gated Security"],
      highlightsText: "",
      description: "",
      flashDealTitle: "",
      flashDealHours: "6",
      priceDropAmount: "0",
      isTopSeller: false,
      unitMode: "single",
      singleUnitLabel: "House #1",
      towerOrPhase: "Tower A",
      floors: "3",
      unitsPerFloor: "4",
      vastuScore: "100",
      compassBearing: "90",
      mainEntrance: "East Facing Main Door",
      kitchenZone: "South-East (Agni Corner)",
      masterSuite: "South-West (Nairuti)",
      vastuNotes: "100% Vastu Compliant Independent House",
      panoramaUrl: "",
      mapsUrl: "",
      assignedAgentId: "",
    });
    setCommuteHubs([]);
    setVastuZones(undefined);
    setCadDrawing(getInitialCadTemplate());
    setDraftMedia([]);
    setEditingSlug(null);
  };

  const openEdit = (p: PropertyItem) => {
    setEditingSlug(p.slug);
    setForm({
      title: p.title,
      developerName: p.developerName,
      propertyType: p.propertyType,
      locality: p.locality,
      address: p.address,
      possessionStatus: p.possessionStatus,
      possessionDate: p.possessionDate,
      reraId: p.reraId,
      basePrice: String(p.basePrice),
      pricePerSqft: String(p.pricePerSqft),
      carpetAreaSqft: String(p.carpetAreaSqft),
      superBuiltupSqft: String(p.superBuiltupSqft),
      facing: p.facing,
      bhkConfig: p.bhkConfig,
      bedrooms: String(p.bedrooms),
      hallsCount: String(p.vastuDetails?.hallsCount ?? 1),
      otherRooms: p.vastuDetails?.otherRooms ?? ["Pooja Room", "Dining Room"],
      bathrooms: String(p.bathrooms),
      parkingSlots: String(p.parkingSlots),
      sqYards: String(p.vastuDetails?.sqYards ?? Math.round(p.superBuiltupSqft / 9)),
      monthlyMaintenance: String(p.monthlyMaintenance),
      jurisdiction: p.jurisdiction || "ghmc",
      carParkingFee: String(p.carParkingFee ?? 0),
      clubhouseFee: String(p.clubhouseFee ?? 0),
      corpusFundPerSqft: String(p.corpusFundPerSqft ?? 0),
      legalCharges: String(p.legalCharges ?? 0),
      amenities: p.amenities || [],
      highlightsText: (p.highlights || []).join("\n"),
      description: p.description,
      flashDealTitle: p.flashDealTitle || "",
      flashDealHours: "6",
      priceDropAmount: String(p.priceDropAmount || 0),
      isTopSeller: p.isTopSeller,
      unitMode: p.totalUnitsCount <= 1 ? "single" : "matrix",
      singleUnitLabel: "House #1",
      towerOrPhase: "Tower A",
      floors: "3",
      unitsPerFloor: "4",
      vastuScore: String(p.vastuDetails?.score ?? 100),
      compassBearing: String(p.vastuDetails?.compassBearing ?? defaultBearingForFacing(p.facing)),
      mainEntrance: p.vastuDetails?.mainEntrance ?? `${p.facing} Facing Main Door`,
      kitchenZone: p.vastuDetails?.kitchenZone ?? "South-East (Agni Corner)",
      masterSuite: p.vastuDetails?.masterSuite ?? "South-West (Nairuti)",
      vastuNotes: p.vastuDetails?.notes ?? `${p.facing} Facing`,
      panoramaUrl: p.panoramaUrl || "",
      mapsUrl: p.mapsUrl || "",
      assignedAgentId: p.assignedAgentId || "",
    });
    setCommuteHubs(p.commuteHubs || []);
    setVastuZones(p.vastuDetails?.zones);
    setCadDrawing(p.vastuDetails?.cadDrawing || getInitialCadTemplate());
    setDraftMedia(
      p.media.map((m) => ({
        id: m.id,
        mediaType: m.mediaType as DraftMedia["mediaType"],
        url: m.url,
        storageKey: m.storageKey ?? undefined,
        title: m.title,
      }))
    );
    setMode("edit");
  };

  const handleToggleAmenity = (a: string) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(a)
        ? prev.amenities.filter((x) => x !== a)
        : [...prev.amenities, a],
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const presignRes = await fetch("/api/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, contentType: file.type }),
      });
      const { uploadUrl, publicUrl, key } = await presignRes.json();

      await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });

      if (mode === "edit" && editingSlug) {
        const patchRes = await fetch(`/api/properties/${editingSlug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            newMediaUrl: publicUrl,
            newMediaKey: key,
            newMediaType: mediaTypeSelect,
            newMediaTitle: file.name,
          }),
        });
        if (patchRes.ok) {
          const { property } = await patchRes.json();
          onPropertyUpdated(property);
        }
      }

      setDraftMedia((prev) => [
        ...prev,
        { mediaType: mediaTypeSelect, url: publicUrl, storageKey: key, title: file.name },
      ]);
      showToast(`Uploaded ${file.name}`);
    } finally {
      setUploading(false);
    }
  };

  const handleAddExternalUrl = () => {
    if (!imageUrlInput.trim()) return;
    setDraftMedia((prev) => [
      ...prev,
      {
        mediaType: mediaTypeSelect,
        url: imageUrlInput.trim(),
        title: "Property Media",
      },
    ]);
    setImageUrlInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const sqYardsNum = Number(form.sqYards || Math.round(Number(form.superBuiltupSqft || 1) / 9));
      const basePriceNum = Number(form.basePrice || 0);
      const ratePerSqYard = sqYardsNum > 0 ? Math.round(basePriceNum / sqYardsNum) : 0;

      const vastuDetails = {
        score: Number(form.vastuScore || 100),
        compassBearing: Number(form.compassBearing || 90),
        mainEntrance: form.mainEntrance,
        kitchenZone: form.kitchenZone,
        masterSuite: form.masterSuite,
        notes: form.vastuNotes,
        hallsCount: Number(form.hallsCount || 1),
        otherRooms: form.otherRooms,
        sqYards: sqYardsNum,
        ratePerSqYard,
        zones:
          vastuZones ||
          getDefaultVastuZones({
            facing: form.facing,
            bedrooms: Number(form.bedrooms || 2),
            halls: Number(form.hallsCount || 1),
            otherRooms: form.otherRooms,
            carpetAreaSqft: Number(form.carpetAreaSqft || 1300),
            kitchenZone: form.kitchenZone,
            masterSuite: form.masterSuite,
          }),
        cadDrawing,
      };

      const payload = {
        title: form.title,
        developerName: form.developerName || "Independent Owner",
        propertyType: form.propertyType,
        locality: form.locality,
        address: form.address || `${form.locality}, Hyderabad`,
        possessionStatus: form.possessionStatus,
        possessionDate: form.possessionDate,
        reraId: form.reraId || "N/A",
        basePrice: Number(form.basePrice),
        pricePerSqft: Number(form.pricePerSqft),
        carpetAreaSqft: Number(form.carpetAreaSqft),
        superBuiltupSqft: Number(form.superBuiltupSqft),
        facing: form.facing,
        bhkConfig: form.bhkConfig,
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        parkingSlots: Number(form.parkingSlots),
        monthlyMaintenance: Number(form.monthlyMaintenance),
        jurisdiction: form.jurisdiction,
        carParkingFee: Number(form.carParkingFee || 0),
        clubhouseFee: Number(form.clubhouseFee || 0),
        corpusFundPerSqft: Number(form.corpusFundPerSqft || 0),
        legalCharges: Number(form.legalCharges || 0),
        amenities: form.amenities,
        highlights: form.highlightsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        description: form.description || `${form.title} in ${form.locality}.`,
        flashDealTitle: form.flashDealTitle.trim() || null,
        flashDealExpiresAt: form.flashDealTitle.trim()
          ? new Date(Date.now() + Number(form.flashDealHours || 6) * 3600 * 1000).toISOString()
          : null,
        priceDropAmount: Number(form.priceDropAmount || 0),
        isTopSeller: form.isTopSeller,
        commuteHubs,
        panoramaUrl: form.panoramaUrl.trim() || null,
        mapsUrl: form.mapsUrl.trim() || null,
        assignedAgentId: form.assignedAgentId || null,
        vastuDetails,
        media: draftMedia,
        unitConfig: {
          mode: form.unitMode,
          singleUnitLabel: form.singleUnitLabel,
          towerOrPhase: form.towerOrPhase,
          floors: Number(form.floors),
          unitsPerFloor: Number(form.unitsPerFloor),
        },
      };

      if (mode === "create") {
        const res = await fetch("/api/properties", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(`Error: ${data.error || "Failed to publish property"}`);
          return;
        }
        onPropertyCreated(data.property, data.units || []);
        showToast(`Listed "${data.property.title}"!`);
        resetForm();
        setMode("list");
        router.refresh();
      } else if (mode === "edit" && editingSlug) {
        const res = await fetch(`/api/properties/${editingSlug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(`Error: ${data.error || "Failed to update property"}`);
          return;
        }
        onPropertyUpdated(data.property);
        showToast(`Updated "${data.property.title}"!`);
        resetForm();
        setMode("list");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: PropertyItem) => {
    if (!confirm(`Delete "${p.title}" and all its units?`)) return;
    const res = await fetch(`/api/properties/${p.slug}`, { method: "DELETE" });
    if (res.ok) {
      onPropertyDeleted(p.id);
      showToast(`Deleted "${p.title}"`);
      router.refresh();
    }
  };

  const handleClearSeedData = async () => {
    if (!confirm("Remove all 10 sample/dummy seed properties and sample leads? Your own listed properties will remain.")) {
      return;
    }
    setCleaning(true);
    try {
      const res = await fetch("/api/properties/seed-cleanup", { method: "DELETE" });
      if (res.ok) {
        const data = await res.json();
        showToast(`Removed ${data.removedProperties} sample properties & ${data.removedLeads} sample leads.`);
        window.location.reload();
      }
    } finally {
      setCleaning(false);
    }
  };

  const filtered = properties.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.locality.toLowerCase().includes(search.toLowerCase()) ||
      p.developerName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {mode === "list" ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Property Listings & Inventory ({properties.length})
              </h2>
              <p className="text-xs text-slate-500">
                Create, edit, upload media, configure Vastu & commute times, or clear sample data.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search properties..."
                  className="rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs"
                />
              </div>
              <button
                type="button"
                disabled={cleaning}
                onClick={handleClearSeedData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {cleaning ? "Clearing..." : "Clear Sample Data"}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setMode("create");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f59e0b] px-3.5 py-2 text-xs font-bold text-[#0f172a] hover:bg-amber-400"
              >
                <Plus className="h-3.5 w-3.5" />
                List New Property
              </button>
            </div>
          </div>

          {/* Mobile Property Cards */}
          <div className="mt-4 space-y-3 md:hidden">
            {filtered.map((p) => {
              const thumb = p.media.find((m) => m.mediaType === "image")?.url;
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={p.title}
                        className="h-14 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                        No Img
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-slate-900">{p.title}</div>
                      <div className="text-[11px] capitalize text-slate-500">
                        {p.propertyType.replace("_", " ")} • {p.locality}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs font-extrabold text-slate-950">
                        <span>{formatINR(p.basePrice)}</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {p.availableUnitsCount}/{p.totalUnitsCount} Avail
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/properties/${p.slug}`}
                      target="_blank"
                      className="flex-1 rounded-lg border border-slate-300 bg-white py-1.5 text-center text-xs font-semibold text-slate-800"
                    >
                      View Live
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="flex-1 rounded-lg bg-[#0f172a] py-1.5 text-xs font-bold text-white"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Property Table */}
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5">Property</th>
                  <th className="py-2.5">Type & Locality</th>
                  <th className="py-2.5">Price</th>
                  <th className="py-2.5">Live Stock</th>
                  <th className="py-2.5">Active Deal</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const thumb = p.media.find((m) => m.mediaType === "image")?.url;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={p.title}
                              className="h-10 w-14 rounded-lg border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-14 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] text-slate-400">
                              No Img
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{p.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {p.developerName} • RERA: {p.reraId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className="font-semibold capitalize text-slate-800">
                          {p.propertyType.replace("_", " ")}
                        </span>
                        <div className="text-[11px] text-slate-500">{p.locality}</div>
                      </td>
                      <td className="py-3 font-extrabold text-slate-900">
                        {formatINR(p.basePrice)}
                        <div className="text-[11px] font-normal text-slate-500">
                          ₹{formatNumberIN(p.pricePerSqft)}/sq.ft
                        </div>
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            p.availableUnitsCount > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {p.availableUnitsCount} / {p.totalUnitsCount} Avail
                        </span>
                      </td>
                      <td className="py-3">
                        {p.flashDealTitle ? (
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            Flash Offer
                          </span>
                        ) : p.priceDropAmount > 0 ? (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Drop {formatINR(p.priceDropAmount)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/properties/${p.slug}`}
                            target="_blank"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="View Live"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                            title="Edit Property"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Delete Property"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {mode === "create" ? "List New Property" : `Edit: ${form.title}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setMode("list");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
              Back to List
            </button>
          </div>

          {/* Core Info */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Property Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Keesara 2BHK Independent House"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Developer / Builder *</label>
              <input
                type="text"
                required
                value={form.developerName}
                onChange={(e) => setForm({ ...form, developerName: e.target.value })}
                placeholder="e.g., SV Constructions"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Property Type *</label>
              <select
                value={form.propertyType}
                onChange={(e) => {
                  const pt = e.target.value;
                  setForm({
                    ...form,
                    propertyType: pt,
                    unitMode: pt === "independent_house" ? "single" : form.unitMode,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="independent_house">Independent House</option>
                <option value="apartment">Apartment</option>
                <option value="villa">Villa</option>
                <option value="plot">Open Plot</option>
                <option value="commercial">Commercial / Warehouse</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Locality *</label>
              <input
                type="text"
                required
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="e.g., Keesara"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Plot/Survey No, Locality, Hyderabad"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Google Maps Link (Directions)
              </label>
              <input
                type="url"
                value={form.mapsUrl}
                onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
                placeholder="https://maps.app.goo.gl/... or Google Maps URL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">RERA / Approval ID</label>
              <input
                type="text"
                value={form.reraId}
                onChange={(e) => setForm({ ...form, reraId: e.target.value })}
                placeholder="P0240000XXXX or Gram Panchayat"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assign Sales Executive (Call / WhatsApp Target)
              </label>
              <select
                value={form.assignedAgentId}
                onChange={(e) => setForm({ ...form, assignedAgentId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
              >
                <option value="">Auto-Assign (Round Robin)</option>
                {agents.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name} {ag.phone ? `(${ag.phone})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing, Auto Sq.Yard Calculator & Specs */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Base Price (INR) *</label>
              <input
                type="number"
                required
                value={form.basePrice}
                onChange={(e) => {
                  const bp = Number(e.target.value || 0);
                  const sqft = Number(form.superBuiltupSqft || 1);
                  setForm({
                    ...form,
                    basePrice: e.target.value,
                    pricePerSqft: sqft > 0 ? String(Math.round(bp / sqft)) : "0",
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Area in Sq.Yards (Auto-Calc)
              </label>
              <input
                type="number"
                value={form.sqYards}
                onChange={(e) => {
                  const syd = Number(e.target.value || 0);
                  const sqft = syd * 9;
                  const bp = Number(form.basePrice || 0);
                  setForm({
                    ...form,
                    sqYards: e.target.value,
                    superBuiltupSqft: String(sqft),
                    carpetAreaSqft: String(Math.round(sqft * 0.8)),
                    pricePerSqft: sqft > 0 ? String(Math.round(bp / sqft)) : "0",
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <span className="mt-0.5 block text-[10px] font-bold text-emerald-700">
                Auto: ₹
                {Number(form.sqYards) > 0
                  ? formatNumberIN(Math.round(Number(form.basePrice || 0) / Number(form.sqYards)))
                  : 0}
                /sq.yd
              </span>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Built-up / Plot (sq.ft)</label>
              <input
                type="number"
                value={form.superBuiltupSqft}
                onChange={(e) => {
                  const sqft = Number(e.target.value || 0);
                  const bp = Number(form.basePrice || 0);
                  setForm({
                    ...form,
                    superBuiltupSqft: e.target.value,
                    sqYards: String(Math.round(sqft / 9)),
                    pricePerSqft: sqft > 0 ? String(Math.round(bp / sqft)) : "0",
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <span className="mt-0.5 block text-[10px] font-semibold text-slate-500">
                Auto: ₹{formatNumberIN(Number(form.pricePerSqft || 0))}/sq.ft
              </span>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Carpet Area (sq.ft)</label>
              <input
                type="number"
                value={form.carpetAreaSqft}
                onChange={(e) => setForm({ ...form, carpetAreaSqft: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">BHK / Config</label>
              <input
                type="text"
                value={form.bhkConfig}
                onChange={(e) => setForm({ ...form, bhkConfig: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Facing</label>
              <select
                value={form.facing}
                onChange={(e) => {
                  const f = e.target.value;
                  setForm({
                    ...form,
                    facing: f,
                    compassBearing: String(defaultBearingForFacing(f)),
                    mainEntrance: `${f} Facing Main Door`,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="East">East</option>
                <option value="West">West</option>
                <option value="North">North</option>
                <option value="South">South</option>
                <option value="North-East">North-East</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Jurisdiction (Telangana)</label>
              <select
                value={form.jurisdiction}
                onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ghmc">GHMC / Municipal (7.6%)</option>
                <option value="gram_panchayat">Gram Panchayat (7.6%)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Possession Status</label>
              <select
                value={form.possessionStatus}
                onChange={(e) => setForm({ ...form, possessionStatus: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ready_to_move">Ready to Move</option>
                <option value="under_construction">Under Construction</option>
                <option value="new_launch">New Launch</option>
              </select>
            </div>
          </div>

          {/* Real Vastu Configuration */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
            <div className="text-xs font-bold text-emerald-950">
              Real Vastu Configuration (Shown in Unit Simulator)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Vastu Score (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.vastuScore}
                  onChange={(e) => setForm({ ...form, vastuScore: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Compass Bearing (°)</label>
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={form.compassBearing}
                  onChange={(e) => setForm({ ...form, compassBearing: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Main Entrance</label>
                <input
                  type="text"
                  value={form.mainEntrance}
                  onChange={(e) => setForm({ ...form, mainEntrance: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Kitchen Zone</label>
                <input
                  type="text"
                  value={form.kitchenZone}
                  onChange={(e) => setForm({ ...form, kitchenZone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Master Bedroom Zone</label>
                <input
                  type="text"
                  value={form.masterSuite}
                  onChange={(e) => setForm({ ...form, masterSuite: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Vastu Summary Notes</label>
                <input
                  type="text"
                  value={form.vastuNotes}
                  onChange={(e) => setForm({ ...form, vastuNotes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Room Selection & Live Vastu Floor Plan Drawing */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Floor Plan Room Selection &amp; Live Vastu Drawing
                </div>
                <p className="text-[11px] text-slate-500">
                  Select Bedrooms, Halls, and Other Rooms to auto-draw the Vastu Floor Plan (or upload your own Floor Plan below).
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5 text-blue-600" />
                Upload Floor Plan Image
                <input
                  type="file"
                  accept="image/*,.svg"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    try {
                      const presignRes = await fetch("/api/media/presign", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ filename: file.name, contentType: file.type }),
                      });
                      const { uploadUrl, publicUrl, key } = await presignRes.json();
                      await fetch(uploadUrl, {
                        method: "PUT",
                        headers: { "Content-Type": file.type || "application/octet-stream" },
                        body: file,
                      });
                      if (mode === "edit" && editingSlug) {
                        await fetch(`/api/properties/${editingSlug}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            newMediaUrl: publicUrl,
                            newMediaKey: key,
                            newMediaType: "floor_plan",
                            newMediaTitle: file.name,
                          }),
                        });
                      }
                      setDraftMedia((prev) => [
                        ...prev,
                        { mediaType: "floor_plan", url: publicUrl, storageKey: key, title: file.name },
                      ]);
                      showToast(`Floor plan "${file.name}" attached!`);
                    } finally {
                      setUploading(false);
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Bedrooms
                    </label>
                    <select
                      value={form.bedrooms}
                      onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} Bedroom{n > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Halls / Living
                    </label>
                    <select
                      value={form.hallsCount}
                      onChange={(e) => setForm({ ...form, hallsCount: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {[1, 2, 3].map((n) => (
                        <option key={n} value={n}>
                          {n} Hall{n > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                    Other Rooms
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {OTHER_ROOM_OPTIONS.map((rm) => {
                      const active = form.otherRooms.includes(rm);
                      return (
                        <button
                          key={rm}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              otherRooms: active
                                ? prev.otherRooms.filter((x) => x !== rm)
                                : [...prev.otherRooms, rm],
                            }))
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            active
                              ? "border-[#0f172a] bg-[#0f172a] text-white"
                              : "border-slate-300 bg-white text-slate-700"
                          }`}
                        >
                          {rm}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <CadFloorPlanEditor
                  title={form.title || "New Property"}
                  facing={form.facing}
                  superBuiltupSqft={Number(form.superBuiltupSqft || 1650)}
                  vastuScore={Number(form.vastuScore || 100)}
                  drawing={cadDrawing}
                  editable
                  onChange={setCadDrawing}
                />
              </div>
            </div>
          </div>

          {/* Inventory Mode + Amenities */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Amenities</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_AMENITIES.map((a) => (
                    <label
                      key={a}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={form.amenities.includes(a)}
                        onChange={() => handleToggleAmenity(a)}
                        className="accent-[#0f172a]"
                      />
                      <span>{a}</span>
                    </label>
                  ))}
                </div>
              </div>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Real property description..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              {mode === "create" && (
                <div>
                  <div className="mb-1.5 text-xs font-bold text-slate-900">Inventory Mode</div>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, unitMode: "single" })}
                      className={`flex-1 rounded-lg border py-1.5 font-semibold ${
                        form.unitMode === "single"
                          ? "border-[#0f172a] bg-[#0f172a] text-white"
                          : "border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      Single House / Unit (1)
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, unitMode: "matrix" })}
                      className={`flex-1 rounded-lg border py-1.5 font-semibold ${
                        form.unitMode === "matrix"
                          ? "border-[#0f172a] bg-[#0f172a] text-white"
                          : "border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      Multi-Unit Project
                    </button>
                  </div>

                  {form.unitMode === "single" ? (
                    <input
                      type="text"
                      value={form.singleUnitLabel}
                      onChange={(e) => setForm({ ...form, singleUnitLabel: e.target.value })}
                      placeholder="Unit Label (e.g. House #1)"
                      className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  ) : (
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={form.towerOrPhase}
                        onChange={(e) => setForm({ ...form, towerOrPhase: e.target.value })}
                        placeholder="Tower A"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={form.floors}
                        onChange={(e) => setForm({ ...form, floors: e.target.value })}
                        placeholder="Floors"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        max={6}
                        value={form.unitsPerFloor}
                        onChange={(e) => setForm({ ...form, unitsPerFloor: e.target.value })}
                        placeholder="Units/Flr"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Commute Hubs */}
              <div className="border-t border-slate-200 pt-2">
                <div className="mb-1 text-xs font-bold text-slate-900">
                  Commute Hubs (Optional — Real Distances)
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Hub (e.g. ORR Exit)"
                    value={hubDraft.hub}
                    onChange={(e) => setHubDraft({ ...hubDraft, hub: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Mins"
                    value={hubDraft.mins}
                    onChange={(e) => setHubDraft({ ...hubDraft, mins: e.target.value })}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!hubDraft.hub.trim()) return;
                      setCommuteHubs((prev) => [
                        ...prev,
                        {
                          hub: hubDraft.hub.trim(),
                          mins: Number(hubDraft.mins || 10),
                          km: Number(hubDraft.km || 5),
                        },
                      ]);
                      setHubDraft({ hub: "", mins: "15", km: "8" });
                    }}
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Add
                  </button>
                </div>
                {commuteHubs.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {commuteHubs.map((c, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] border border-slate-200"
                      >
                        {c.mins}m to {c.hub}
                        <button
                          type="button"
                          onClick={() =>
                            setCommuteHubs((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-red-500"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Media & 360° Panorama */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900">
                Property Media & 360° Panorama
              </div>
              <select
                value={mediaTypeSelect}
                onChange={(e) => setMediaTypeSelect(e.target.value as DraftMedia["mediaType"])}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
              >
                <option value="image">Gallery Image</option>
                <option value="floor_plan">Floor Plan</option>
                <option value="video">Drone Video</option>
                <option value="brochure_pdf">PDF Brochure</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload File (R2 / Local)"}
                <input type="file" onChange={handleFileUpload} className="hidden" />
              </label>

              <div className="flex min-w-[220px] flex-1 gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste image/floorplan URL..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddExternalUrl}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                >
                  Add URL
                </button>
              </div>
            </div>

            <input
              type="url"
              value={form.panoramaUrl}
              onChange={(e) => setForm({ ...form, panoramaUrl: e.target.value })}
              placeholder="Optional 360° Equirectangular Panorama Image URL"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />

            {draftMedia.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3 md:grid-cols-4">
                {draftMedia.map((m, idx) => (
                  <div
                    key={m.id || idx}
                    className="relative flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 text-[11px]"
                  >
                    {(m.mediaType === "image" || m.mediaType === "floor_plan") && (
                      <img
                        src={m.url}
                        alt={m.title}
                        className="h-10 w-12 shrink-0 rounded-md border border-slate-200 object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-bold uppercase text-slate-500">
                        {m.mediaType.replace("_", " ")}
                      </div>
                      <div className="truncate text-slate-800">{m.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (mode === "edit" && editingSlug && m.id) {
                          const res = await fetch(`/api/properties/${editingSlug}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ removeMediaId: m.id }),
                          });
                          if (res.ok) {
                            const { property } = await res.json();
                            onPropertyUpdated(property);
                          }
                        }
                        setDraftMedia((prev) => prev.filter((_, i) => i !== idx));
                        showToast(`Removed ${m.title}`);
                      }}
                      title="Delete Media"
                      className="rounded-md p-1 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setMode("list");
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#f59e0b] px-6 py-2 text-xs font-bold text-[#0f172a] hover:bg-amber-400 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : mode === "create"
                ? "Publish Property"
                : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
