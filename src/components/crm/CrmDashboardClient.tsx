"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  Grid3X3,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { LeadDrawer } from "./LeadDrawer";
import type { SessionUser } from "@/lib/auth";
import type { LeadItem, PropertyItem, UnitItem } from "@/types/propmart";

interface CrmDashboardClientProps {
  user: SessionUser;
  initialLeads: LeadItem[];
  initialProperties: PropertyItem[];
  initialUnits: UnitItem[];
}

const PIPELINE_COLUMNS = [
  { key: "new_lead", label: "New Lead", dot: "bg-blue-500" },
  { key: "contacted", label: "Contacted / Qualified", dot: "bg-amber-500" },
  { key: "site_visit_scheduled", label: "Site Visit Scheduled", dot: "bg-indigo-500" },
  { key: "site_visit_done", label: "Site Visit Done", dot: "bg-teal-500" },
  { key: "negotiation", label: "Negotiation / Token", dot: "bg-orange-500" },
  { key: "closed_won", label: "Closed Won / Sold", dot: "bg-emerald-500" },
  { key: "closed_lost", label: "Closed Lost", dot: "bg-slate-400" },
] as const;

function DraggableLeadCard({
  lead,
  onOpenDetails,
}: {
  lead: LeadItem;
  onOpenDetails: (l: LeadItem) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  const isOverdue =
    lead.nextFollowupAt &&
    !["closed_won", "closed_lost"].includes(lead.stage) &&
    new Date(lead.nextFollowupAt).getTime() < Date.now();

  const latestVisit = lead.siteVisits[0];
  const initials = lead.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-xs transition hover:shadow-md ${
        isDragging ? "opacity-60 ring-2 ring-blue-500" : ""
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold text-slate-900">{lead.name}</div>
          <div className="truncate text-[11px] text-slate-500">{lead.propertyTitle}</div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs">
        <span className="font-extrabold text-slate-900">{formatINR(lead.dealValue)}</span>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
          {lead.leadSource.replace("_", " ")}
        </span>
      </div>

      {latestVisit && (
        <div className="mt-2 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-800">
          📅 {latestVisit.visitDate} • {latestVisit.timeSlot.split("-")[0]}
        </div>
      )}

      {isOverdue && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
          <AlertTriangle className="h-3 w-3" />
          Follow-up Overdue
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-slate-100">
        <a
          href={`tel:${lead.phone}`}
          onPointerDown={(e) => e.stopPropagation()}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          title="Call"
        >
          <Phone className="h-3.5 w-3.5" />
        </a>
        <a
          href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          onPointerDown={(e) => e.stopPropagation()}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          title="WhatsApp"
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onOpenDetails(lead)}
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100"
        >
          Details
        </button>
      </div>
    </div>
  );
}

function DroppableColumn({
  colKey,
  label,
  dot,
  leads,
  onOpenDetails,
}: {
  colKey: string;
  label: string;
  dot: string;
  leads: LeadItem[];
  onOpenDetails: (l: LeadItem) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: colKey });
  const totalValue = leads.reduce((sum, l) => sum + Number(l.dealValue || 0), 0);

  return (
    <div
      ref={setNodeRef}
      className={`flex w-64 shrink-0 flex-col rounded-xl border p-2.5 transition ${
        isOver ? "border-blue-400 bg-blue-50/50" : "border-slate-200 bg-slate-50/80"
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${dot}`} />
          <span className="text-xs font-bold text-slate-900">{label}</span>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          {leads.length} • {formatINR(totalValue)}
        </span>
      </div>

      <div className="space-y-2.5 min-h-[200px]">
        {leads.map((l) => (
          <DraggableLeadCard key={l.id} lead={l} onOpenDetails={onOpenDetails} />
        ))}
      </div>
    </div>
  );
}

export function CrmDashboardClient({
  user,
  initialLeads,
  initialProperties,
  initialUnits,
}: CrmDashboardClientProps) {
  const router = useRouter();
  const [leadsList, setLeadsList] = useState<LeadItem[]>(initialLeads);
  const [unitsList, setUnitsList] = useState<UnitItem[]>(initialUnits);
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [mobileStage, setMobileStage] = useState<string>("site_visit_scheduled");
  const [selectedMatrixPropId, setSelectedMatrixPropId] = useState<string>(
    initialProperties[0]?.id ?? ""
  );
  const [newLeadModal, setNewLeadModal] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState({
    name: "",
    phone: "",
    propertyId: initialProperties[0]?.id ?? "",
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const refreshLeads = async () => {
    const res = await fetch("/api/leads");
    if (res.ok) {
      const data = await res.json();
      setLeadsList(data.leads);
      if (selectedLead) {
        const updated = data.leads.find((l: LeadItem) => l.id === selectedLead.id);
        if (updated) setSelectedLead(updated);
      }
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const leadId = String(active.id);
    const targetStage = String(over.id) as LeadItem["stage"];
    const currentLead = leadsList.find((l) => l.id === leadId);
    if (!currentLead || currentLead.stage === targetStage) return;

    setLeadsList((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stage: targetStage } : l))
    );

    await fetch(`/api/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: targetStage }),
    });
    await refreshLeads();
  };

  const handleToggleUnit = async (unit: UnitItem) => {
    const nextStatus =
      unit.status === "available"
        ? "blocked"
        : unit.status === "blocked"
        ? "sold"
        : "available";

    setUnitsList((prev) =>
      prev.map((u) => (u.id === unit.id ? { ...u, status: nextStatus } : u))
    );

    await fetch(`/api/units/${unit.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newLeadForm,
        leadSource: "manual",
      }),
    });
    if (res.ok) {
      setNewLeadModal(false);
      setNewLeadForm({ name: "", phone: "", propertyId: initialProperties[0]?.id ?? "" });
      await refreshLeads();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/login");
  };

  // KPI Metrics
  const activeLeads = leadsList.filter((l) => l.stage !== "closed_lost");
  const wonLeads = leadsList.filter((l) => l.stage === "closed_won");
  const scheduledVisits = leadsList.filter((l) =>
    ["site_visit_scheduled", "site_visit_done"].includes(l.stage)
  );
  const pipelineValue = activeLeads.reduce((sum, l) => sum + Number(l.dealValue || 0), 0);
  const closedWonValue = wonLeads.reduce((sum, l) => sum + Number(l.dealValue || 0), 0);
  const conversionRate =
    leadsList.length > 0 ? ((wonLeads.length / leadsList.length) * 100).toFixed(1) : "0.0";

  const matrixUnits = unitsList.filter((u) => u.propertyId === selectedMatrixPropId);
  const matrixFloors = Array.from(new Set(matrixUnits.map((u) => u.floorOrRow))).sort(
    (a, b) => b - a
  );

  // Recent activities across leads
  const recentActivities = leadsList
    .flatMap((l) => l.activities.map((a) => ({ ...a, leadName: l.name })))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div className="flex min-h-screen bg-slate-100 pb-16 md:pb-0">
      {/* Left Dark Navy Icon Rail (Desktop) */}
      <aside className="hidden w-16 shrink-0 flex-col items-center justify-between bg-[#0f172a] py-4 text-slate-400 md:flex">
        <div className="flex flex-col items-center gap-5">
          <Link
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f59e0b] text-[#0f172a]"
            title="PropMart Storefront"
          >
            <Building2 className="h-5 w-5" />
          </Link>
          <Link href="/crm" className="rounded-lg bg-slate-800 p-2.5 text-white" title="Pipeline">
            <LayoutDashboard className="h-5 w-5" />
          </Link>
          <Link href="/admin" className="rounded-lg p-2.5 hover:bg-slate-800 hover:text-white" title="Unit Matrix & Admin">
            <Grid3X3 className="h-5 w-5" />
          </Link>
          <Link href="/admin?tab=analytics" className="rounded-lg p-2.5 hover:bg-slate-800 hover:text-white" title="Analytics">
            <BarChart3 className="h-5 w-5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg p-2.5 hover:bg-slate-800 hover:text-white"
          title="Sign Out"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Top Header */}
        <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">
                PropMart CRM & Admin Sales Dashboard
              </h1>
              <p className="text-xs text-slate-500">
                Signed in as <strong>{user.name}</strong> ({user.role.replace("_", " ")})
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNewLeadModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                New Lead
              </button>
              <Link
                href="/admin"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Admin Portal
              </Link>
              <Link
                href="/"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Storefront
              </Link>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="mt-3 flex gap-5 overflow-x-auto border-t border-slate-100 pt-2.5 text-xs font-semibold">
            <span className="border-b-2 border-blue-600 pb-1.5 text-blue-600">
              Leads & Pipeline (Active)
            </span>
            <Link href="/admin" className="pb-1.5 text-slate-500 hover:text-slate-900">
              Unit Inventory Matrix
            </Link>
            <Link href="/admin?tab=analytics" className="pb-1.5 text-slate-500 hover:text-slate-900">
              Analytics & Attribution
            </Link>
          </div>
        </header>

        <div className="p-4 sm:p-6 space-y-5">
          {/* 5 KPI Cards matching mockup #5 */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Users className="h-4 w-4 text-blue-600" />
                Active Leads
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {activeLeads.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Calendar className="h-4 w-4 text-indigo-600" />
                Site Visits
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {scheduledVisits.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <TrendingUp className="h-4 w-4 text-sky-600" />
                Pipeline Value
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {formatINR(pipelineValue)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Closed Won
              </div>
              <div className="mt-1 text-xl font-extrabold text-emerald-700">
                {formatINR(closedWonValue)}
              </div>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:col-span-1">
              <div className="text-xs text-slate-500">Conversion Rate</div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {conversionRate}%
              </div>
            </div>
          </div>

          {/* Desktop Split: Kanban Board (Left) + Live Unit Matrix Monitor & Activity Feed (Right) */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Kanban Board */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs xl:col-span-9">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Kanban Board</h2>
                  <p className="text-[11px] text-slate-500">
                    Drag & drop leads across stages or click Details for activity timeline
                  </p>
                </div>
              </div>

              {/* Mobile Stage Selector Tabs (mockup #3) */}
              <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 md:hidden">
                {PIPELINE_COLUMNS.map((col) => {
                  const count = leadsList.filter((l) => l.stage === col.key).length;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => setMobileStage(col.key)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${
                        mobileStage === col.key
                          ? "bg-[#2563eb] text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {col.label} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Mobile Single-Column List */}
              <div className="space-y-2.5 md:hidden">
                {leadsList
                  .filter((l) => l.stage === mobileStage)
                  .map((l) => (
                    <DraggableLeadCard
                      key={l.id}
                      lead={l}
                      onOpenDetails={setSelectedLead}
                    />
                  ))}
              </div>

              {/* Desktop Horizontal Kanban */}
              <div className="hidden overflow-x-auto pb-2 md:block">
                <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                  <div className="flex gap-3">
                    {PIPELINE_COLUMNS.map((col) => (
                      <DroppableColumn
                        key={col.key}
                        colKey={col.key}
                        label={col.label}
                        dot={col.dot}
                        leads={leadsList.filter((l) => l.stage === col.key)}
                        onOpenDetails={setSelectedLead}
                      />
                    ))}
                  </div>
                </DndContext>
              </div>
            </div>

            {/* Right Panel: Live Unit Matrix Monitor + Live Activity Feed (mockup #5) */}
            <div className="space-y-4 xl:col-span-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900">
                    Live Unit Matrix Monitor
                  </h3>
                  <Link href="/admin" className="text-[11px] font-semibold text-blue-600">
                    Full View
                  </Link>
                </div>

                <select
                  value={selectedMatrixPropId}
                  onChange={(e) => setSelectedMatrixPropId(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800"
                >
                  {initialProperties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>

                <div className="mt-3 space-y-1">
                  {matrixFloors.slice(0, 6).map((floor) => (
                    <div key={floor} className="flex items-center gap-1 text-[10px]">
                      <span className="w-7 font-mono text-slate-400">F{floor}</span>
                      <div className="grid flex-1 grid-cols-4 gap-1">
                        {matrixUnits
                          .filter((u) => u.floorOrRow === floor)
                          .slice(0, 4)
                          .map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => handleToggleUnit(u)}
                              title={`Click to cycle status (${u.unitNumber}: ${u.status})`}
                              className={`rounded py-1 font-mono font-bold text-white transition ${
                                u.status === "available"
                                  ? "bg-emerald-500 hover:bg-emerald-600"
                                  : u.status === "blocked"
                                  ? "bg-amber-400 text-slate-950 hover:bg-amber-500"
                                  : "bg-red-500 hover:bg-red-600"
                              }`}
                            >
                              {u.unitNumber}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-slate-400">
                  Click any tile to toggle Available → Blocked → Sold (syncs storefront live).
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900">Live Activity Feed</h3>
                <div className="mt-2.5 space-y-2.5">
                  {recentActivities.map((act) => (
                    <div key={act.id} className="border-l-2 border-blue-500 pl-2.5 text-[11px]">
                      <div className="font-semibold text-slate-900">{act.leadName}</div>
                      <div className="text-slate-600 line-clamp-2">
                        {String(act.payload?.message || act.activityType.replace(/_/g, " "))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lead Slide-Over Drawer */}
      <LeadDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onLeadUpdated={refreshLeads}
      />

      {/* New Lead Modal */}
      {newLeadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreateLead}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">Add New CRM Lead</h3>
            <input
              type="text"
              required
              placeholder="Buyer Name"
              value={newLeadForm.name}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Phone (+91...)"
              value={newLeadForm.phone}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={newLeadForm.propertyId}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, propertyId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {initialProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewLeadModal(false)}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#2563eb] py-2 text-xs font-bold text-white"
              >
                Create Lead
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
