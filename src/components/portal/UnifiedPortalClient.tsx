"use client";

import React, { useEffect, useState } from "react";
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
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Grid3X3,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Phone,
  PhoneCall,
  Plus,
  Settings,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { formatINR, formatNumberIN } from "@/lib/format";
import { CommissionSplitModal } from "@/components/crm/CommissionSplitModal";
import { LeadDrawer } from "@/components/crm/LeadDrawer";
import { PropertyListingStudio } from "@/components/admin/PropertyListingStudio";
import type { SessionUser } from "@/lib/auth";
import type { LeadItem, PropertyItem, UnitItem } from "@/types/propmart";

export type PortalTab =
  | "pipeline"
  | "callbacks"
  | "properties"
  | "matrix"
  | "visits"
  | "agents"
  | "analytics"
  | "settings";

interface UnifiedPortalClientProps {
  user: SessionUser;
  initialLeads: LeadItem[];
  initialProperties: PropertyItem[];
  initialUnits: UnitItem[];
  salesAgents?: { id: string; name: string; phone: string | null }[];
  initialTab?: PortalTab;
}

interface SiteVisitRow {
  id: string;
  leadId: string;
  propertyId: string;
  visitDate: string;
  timeSlot: string;
  visitMode: string;
  status: string;
  leadName: string;
  leadPhone: string;
  assignedAgentId?: string | null;
  agentName: string;
  propertyTitle: string;
}

interface AgentRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  totalLeads: number;
  siteVisits: number;
  closedWon: number;
  pipelineValue: number;
  conversionRate: number;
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

      {lead.isHotLead && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 ring-1 ring-rose-300">
          🔥 {lead.intentScore}/100 Ready to Close
        </div>
      )}

      {(lead.leadSource === "callback" ||
        lead.activities[0]?.activityType === "callback_requested") && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-300">
          📞 Callback Request Raised • {lead.agentName}
        </div>
      )}

      {latestVisit && (
        <div className="mt-2 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-800">
          {latestVisit.visitDate} • {latestVisit.timeSlot.split("-")[0]}
        </div>
      )}

      {isOverdue && (
        <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
          <AlertTriangle className="h-3 w-3" />
          Follow-up Overdue
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2">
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

      <div className="min-h-[220px] space-y-2.5">
        {leads.map((l) => (
          <DraggableLeadCard key={l.id} lead={l} onOpenDetails={onOpenDetails} />
        ))}
      </div>
    </div>
  );
}

export function UnifiedPortalClient({
  user,
  initialLeads,
  initialProperties,
  initialUnits,
  salesAgents = [],
  initialTab = "pipeline",
}: UnifiedPortalClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab);
  const [leadsList, setLeadsList] = useState<LeadItem[]>(initialLeads);
  const [propertiesList, setPropertiesList] = useState<PropertyItem[]>(initialProperties);
  const [unitsList, setUnitsList] = useState<UnitItem[]>(initialUnits);
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [commissionLead, setCommissionLead] = useState<LeadItem | null>(null);
  const [mobileStage, setMobileStage] = useState<string>("site_visit_scheduled");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Matrix state
  const [selectedMatrixPropId, setSelectedMatrixPropId] = useState<string>(
    initialProperties[0]?.id ?? ""
  );
  const [editingUnit, setEditingUnit] = useState<UnitItem | null>(null);
  const [blockLeadId, setBlockLeadId] = useState<string>(initialLeads[0]?.id ?? "");
  const [toast, setToast] = useState<string | null>(null);

  // New Lead Modal
  const [newLeadModal, setNewLeadModal] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState({
    name: "",
    phone: "",
    email: "",
    propertyId: initialProperties[0]?.id ?? "",
    stage: "new_lead",
    leadSource: "manual",
    assignedAgentId: "",
    dealValue: String(initialProperties[0]?.basePrice ?? 0),
    nextFollowupAt: "",
    note: "",
  });

  // Site Visits, Agents, Analytics
  const [visitsList, setVisitsList] = useState<SiteVisitRow[]>([]);
  const [agentsList, setAgentsList] = useState<AgentRow[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [newAgentModal, setNewAgentModal] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [newAgentForm, setNewAgentForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  // Admin Site Visit Slot Booking Modal & Calendar Filter & Edit Modal
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [calendarAgentFilter, setCalendarAgentFilter] = useState<string>("all");
  const [visitStatusFilter, setVisitStatusFilter] = useState<"all" | "scheduled" | "completed" | "cancelled">("all");
  const [bookSlotModal, setBookSlotModal] = useState(false);
  const [editingVisit, setEditingVisit] = useState<SiteVisitRow | null>(null);
  const [editVisitForm, setEditVisitForm] = useState({
    visitDate: "",
    timeSlot: "",
    visitMode: "in_person",
    status: "scheduled",
  });
  const [slotForm, setSlotForm] = useState({
    propertyId: initialProperties[0]?.id ?? "",
    visitDate: new Date(Date.now() + 86400000).toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    timeSlot: "10:00 AM - 11:30 AM",
    visitMode: "in_person",
    name: "",
    phone: "",
  });

  // Settings: Change Password
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshAllSecondary = async () => {
    const [visitsRes, analyticsRes] = await Promise.all([
      fetch("/api/site-visits"),
      fetch("/api/analytics"),
    ]);
    if (visitsRes.ok) {
      const d = await visitsRes.json();
      setVisitsList(d.siteVisits || []);
    }
    if (analyticsRes.ok) {
      setAnalytics(await analyticsRes.json());
    }
    if (user.role === "super_admin") {
      const agentsRes = await fetch("/api/agents");
      if (agentsRes.ok) {
        const d = await agentsRes.json();
        setAgentsList(d.agents || []);
      }
    }
  };

  useEffect(() => {
    refreshAllSecondary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    refreshAllSecondary();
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
    if (targetStage === "closed_won") {
      setCommissionLead({ ...currentLead, stage: targetStage });
    }
    await refreshLeads();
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
        `Unit ${unit.unitNumber} marked ${newStatus.toUpperCase()} — Storefront synced!`
      );
    }
  };

  const handleCycleUnit = async (unit: UnitItem) => {
    const nextStatus =
      unit.status === "available"
        ? "blocked"
        : unit.status === "blocked"
        ? "sold"
        : "available";
    await handleUnitUpdate(unit, nextStatus);
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newLeadForm.name,
        phone: newLeadForm.phone,
        email: newLeadForm.email || undefined,
        propertyId: newLeadForm.propertyId || undefined,
        stage: newLeadForm.stage,
        leadSource: newLeadForm.leadSource,
        assignedAgentId: newLeadForm.assignedAgentId || undefined,
        dealValue: Number(newLeadForm.dealValue || 0),
        nextFollowupAt: newLeadForm.nextFollowupAt || undefined,
        note: newLeadForm.note || undefined,
      }),
    });
    if (res.ok) {
      setNewLeadModal(false);
      setNewLeadForm({
        name: "",
        phone: "",
        email: "",
        propertyId: propertiesList[0]?.id ?? "",
        stage: "new_lead",
        leadSource: "manual",
        assignedAgentId: "",
        dealValue: String(propertiesList[0]?.basePrice ?? 0),
        nextFollowupAt: "",
        note: "",
      });
      await refreshLeads();
      showToast("Lead created in CRM pipeline");
    }
  };

  const handleVisitStatus = async (visitId: string, status: "completed" | "cancelled") => {
    const res = await fetch(`/api/site-visits/${visitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Site visit marked ${status}`);
      await refreshLeads();
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    if (!confirm("Delete this site visit record?")) return;
    const res = await fetch(`/api/site-visits/${visitId}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Site visit deleted");
      await refreshLeads();
    }
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAgentId) {
      const res = await fetch(`/api/agents/${editingAgentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAgentForm),
      });
      if (res.ok) {
        setNewAgentModal(false);
        setEditingAgentId(null);
        setNewAgentForm({ name: "", email: "", phone: "", password: "" });
        showToast("Sales Agent updated!");
        await refreshAllSecondary();
      }
    } else {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAgentForm),
      });
      if (res.ok) {
        setNewAgentModal(false);
        setNewAgentForm({ name: "", email: "", phone: "", password: "" });
        showToast("Sales Agent account created!");
        await refreshAllSecondary();
      }
    }
  };

  const handleDeleteAgent = async (agent: AgentRow) => {
    if (!confirm(`Delete sales agent "${agent.name}"?`)) return;
    const res = await fetch(`/api/agents/${agent.id}`, { method: "DELETE" });
    if (res.ok) {
      showToast(`Deleted agent "${agent.name}"`);
      await refreshAllSecondary();
    }
  };

  const handleToggleAgentActive = async (agent: AgentRow) => {
    const res = await fetch(`/api/agents/${agent.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !agent.isActive }),
    });
    if (res.ok) {
      await refreshAllSecondary();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  };

  // Live KPI Metrics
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
  const selectedMatrixProp = propertiesList.find((p) => p.id === selectedMatrixPropId);

  const recentActivities = leadsList
    .flatMap((l) => l.activities.map((a) => ({ ...a, leadName: l.name })))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  const pendingCallbacksCount = leadsList.filter(
    (l) =>
      !["closed_won", "closed_lost"].includes(l.stage) &&
      (l.activities[0]?.activityType === "callback_requested" ||
        (l.leadSource === "callback" && l.stage === "new_lead"))
  ).length;
  const scheduledVisitsCount = visitsList.filter((v) => v.status === "scheduled").length;

  const navItems: {
    key: PortalTab;
    label: string;
    shortLabel: string;
    badge?: number;
    icon: React.ReactNode;
    adminOnly?: boolean;
  }[] = [
    { key: "pipeline", label: "Leads & Pipeline (CRM)", shortLabel: "Pipeline", icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    {
      key: "callbacks",
      label: "Callback Requests",
      shortLabel: "Callbacks",
      badge: pendingCallbacksCount,
      icon: <PhoneCall className="h-4 w-4 shrink-0" />,
    },
    {
      key: "visits",
      label: "Site Visit Requests",
      shortLabel: "Site Visits",
      badge: scheduledVisitsCount,
      icon: <Calendar className="h-4 w-4 shrink-0" />,
    },
    {
      key: "properties",
      label: "Properties & Listings",
      shortLabel: "Listings",
      icon: <Home className="h-4 w-4 shrink-0" />,
      adminOnly: true,
    },
    { key: "matrix", label: "Unit Inventory Matrix", shortLabel: "Unit Matrix", icon: <Grid3X3 className="h-4 w-4 shrink-0" /> },
    {
      key: "agents",
      label: "Agents & Performance",
      shortLabel: "Agents",
      icon: <Users className="h-4 w-4 shrink-0" />,
      adminOnly: true,
    },
    { key: "analytics", label: "Analytics", shortLabel: "Analytics", icon: <BarChart3 className="h-4 w-4 shrink-0" /> },
    { key: "settings", label: "Settings", shortLabel: "Settings", icon: <Settings className="h-4 w-4 shrink-0" /> },
  ];

  const visibleTabs = navItems.filter((t) => !t.adminOnly || user.role === "super_admin");
  const activeTabInfo = visibleTabs.find((t) => t.key === activeTab) ?? visibleTabs[0];

  return (
    <div className="flex min-h-screen bg-slate-100 pb-24 md:pb-0">
      {/* Desktop Left Dark Navy Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between bg-[#0f172a] p-3 text-slate-300 md:flex">
        <div className="space-y-4 overflow-y-auto no-scrollbar">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl bg-slate-800/70 px-2.5 py-2 transition hover:bg-slate-800"
            title="View Public Storefront"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5">
              <img src="/logo.jpg" alt="Hyderabad RealEstate" className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-white">Hyderabad RealEstate</div>
              <div className="truncate text-[10px] text-amber-400">CRM &amp; Admin Portal</div>
            </div>
          </Link>

          <nav className="space-y-1">
            {visibleTabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeTab === item.key
                    ? "bg-[#2563eb] text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      activeTab === item.key
                        ? "bg-white/20 text-white"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-1.5 border-t border-slate-800 pt-3">
          <Link
            href="/"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-950/50 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col justify-between bg-[#0f172a] p-4 text-slate-200 shadow-2xl">
            <div className="space-y-4 overflow-y-auto no-scrollbar">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5">
                    <img src="/logo.jpg" alt="Hyderabad RealEstate" className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-white">Hyderabad RealEstate</div>
                    <div className="text-[10px] text-slate-400">
                      {user.name} ({user.role.replace("_", " ")})
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-1">
                {visibleTabs.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-xs font-semibold transition ${
                      activeTab === item.key
                        ? "bg-[#2563eb] text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-slate-800 pt-3">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                <ExternalLink className="h-4 w-4" />
                <span>View Public Storefront</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-400 hover:bg-rose-950/50"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Compact Sticky Header (No duplicate tab bar) */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-sm sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold text-slate-900 md:text-lg">
                  <span className="md:hidden">{activeTabInfo?.shortLabel ?? "CRM"}</span>
                  <span className="hidden md:inline">
                    Hyderabad RealEstate CRM &amp; Admin Dashboard
                  </span>
                </h1>
                <p className="hidden text-xs text-slate-500 md:block">
                  Signed in as <strong>{user.name}</strong> ({user.role.replace("_", " ")})
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setNewLeadModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#2563eb] px-2.5 py-2 text-xs font-bold text-white hover:bg-blue-700 sm:px-3"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New</span> Lead
              </button>
              {user.role === "super_admin" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("properties")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#f59e0b] px-2.5 py-2 text-xs font-bold text-[#0f172a] hover:bg-amber-400 sm:px-3"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">List</span> Property
                </button>
              )}
              <Link
                href="/"
                className="hidden items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 md:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Storefront
              </Link>
            </div>
          </div>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          {toast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {toast}
            </div>
          )}

          {leadsList.some((l) => l.isHotLead && l.stage !== "closed_won" && l.stage !== "closed_lost") && (
            <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800">
              <span>
                🔥 Hot-Lead Alert: {leadsList.filter((l) => l.isHotLead).length} high-intent buyer(s) pinned to top of Kanban columns!
              </span>
            </div>
          )}

          {/* Live Callback Requests Raised by Customers */}
          {(() => {
            const callbackLeads = leadsList.filter(
              (l) =>
                !["closed_won", "closed_lost"].includes(l.stage) &&
                (l.activities[0]?.activityType === "callback_requested" ||
                  (l.leadSource === "callback" && l.stage === "new_lead"))
            );
            if (callbackLeads.length === 0) return null;
            return (
              <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 shadow-xs space-y-2">
                <div className="text-xs font-extrabold text-amber-950">
                  📞 Callback Requests Raised by Customers ({callbackLeads.length})
                </div>
                <div className="space-y-2">
                  {callbackLeads.map((cb) => (
                    <div
                      key={cb.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          Callback request raised by {cb.name}
                        </span>{" "}
                        <span className="text-slate-600">({cb.phone})</span> for{" "}
                        <strong className="text-slate-900">{cb.propertyTitle}</strong>
                        <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          Assigned: {cb.agentName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${cb.phone}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          <Phone className="h-3 w-3" /> Call Now
                        </a>
                        <button
                          type="button"
                          onClick={() => setSelectedLead(cb)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50"
                        >
                          Open Lead
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/leads/${cb.id}/activities`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                activityType: "note",
                                message: `Called customer back (${cb.phone})`,
                              }),
                            });
                            if (cb.stage === "new_lead") {
                              await fetch(`/api/leads/${cb.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ stage: "contacted" }),
                              });
                            }
                            await refreshLeads();
                            showToast(`Marked callback handled for ${cb.name}`);
                          }}
                          className="rounded-lg bg-[#0f172a] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                        >
                          Mark Called
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Live 5 KPI Cards — Sleek Horizontal Snap-Scroll on Mobile, 5-Col Grid on Desktop */}
          <div className="flex gap-2.5 overflow-x-auto snap-x no-scrollbar pb-1 md:grid md:grid-cols-5 md:gap-3 md:overflow-visible md:pb-0">
            <div className="min-w-[140px] shrink-0 snap-start rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs md:min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Users className="h-4 w-4 text-blue-600" />
                Active Leads
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {activeLeads.length}
              </div>
            </div>
            <div className="min-w-[140px] shrink-0 snap-start rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs md:min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Calendar className="h-4 w-4 text-indigo-600" />
                Site Visits
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {scheduledVisits.length}
              </div>
            </div>
            <div className="min-w-[145px] shrink-0 snap-start rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs md:min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <TrendingUp className="h-4 w-4 text-sky-600" />
                Pipeline Value
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {formatINR(pipelineValue)}
              </div>
            </div>
            <div className="min-w-[140px] shrink-0 snap-start rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs md:min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Closed Won
              </div>
              <div className="mt-1 text-xl font-extrabold text-emerald-700">
                {formatINR(closedWonValue)}
              </div>
            </div>
            <div className="min-w-[140px] shrink-0 snap-start rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs md:min-w-0">
              <div className="text-xs text-slate-500">Conversion Rate</div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {conversionRate}%
              </div>
            </div>
          </div>

          {/* TAB 1: LEADS & PIPELINE (CRM) */}
          {activeTab === "pipeline" && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs xl:col-span-9">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Kanban Board</h2>
                    <p className="text-[11px] text-slate-500">
                      Drag & drop leads across stages or click Details for activity timeline
                    </p>
                  </div>
                </div>

                {/* Mobile stage selector */}
                <div className="mb-3 flex gap-1.5 overflow-x-auto snap-x no-scrollbar pb-1 md:hidden">
                  {PIPELINE_COLUMNS.map((col) => {
                    const cnt = leadsList.filter((l) => l.stage === col.key).length;
                    return (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() => setMobileStage(col.key)}
                        className={`shrink-0 snap-start whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          mobileStage === col.key
                            ? "bg-[#2563eb] text-white shadow-xs"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {col.label.split(" / ")[0]} ({cnt})
                      </button>
                    );
                  })}
                </div>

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

                <div className="hidden overflow-x-auto pb-2 md:block">
                  <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                    <div className="flex gap-3">
                      {PIPELINE_COLUMNS.map((col) => (
                        <DroppableColumn
                          key={col.key}
                          colKey={col.key}
                          label={col.label}
                          dot={col.dot}
                          leads={leadsList
                            .filter((l) => l.stage === col.key)
                            .sort((a, b) => (b.intentScore || 0) - (a.intentScore || 0))}
                          onOpenDetails={setSelectedLead}
                        />
                      ))}
                    </div>
                  </DndContext>
                </div>
              </div>

              {/* Right Panel: Live Unit Matrix Monitor + Live Activity Feed (Desktop XL+) */}
              <div className="hidden space-y-4 xl:block xl:col-span-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">
                      Live Unit Matrix Monitor
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("matrix")}
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Full Matrix
                    </button>
                  </div>

                  <select
                    value={selectedMatrixPropId}
                    onChange={(e) => setSelectedMatrixPropId(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800"
                  >
                    {propertiesList.map((p) => (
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
                                onClick={() => handleCycleUnit(u)}
                                title={`Click to toggle (${u.unitNumber}: ${u.status})`}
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
                    Click any tile to toggle Available → Blocked → Sold.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h3 className="text-xs font-bold text-slate-900">Live Activity Feed</h3>
                  <div className="mt-2.5 space-y-2.5">
                    {recentActivities.map((act) => (
                      <div key={act.id} className="border-l-2 border-blue-500 pl-2.5 text-[11px]">
                        <div className="font-semibold text-slate-900">{act.leadName}</div>
                        <div className="line-clamp-2 text-slate-600">
                          {String(act.payload?.message || act.activityType.replace(/_/g, " "))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1.5: DEDICATED CALLBACK REQUESTS TAB */}
          {activeTab === "callbacks" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Client Callback Requests
                </h2>
                <p className="text-xs text-slate-500">
                  All callback requests raised by clients on the website, with instant Call &amp; WhatsApp actions.
                </p>
              </div>

              {(() => {
                const allCallbacks = leadsList.filter(
                  (l) =>
                    l.leadSource === "callback" ||
                    l.activities.some((a) => a.activityType === "callback_requested")
                );
                if (allCallbacks.length === 0) {
                  return (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-xs text-slate-500">
                      No callback requests from clients yet.
                    </div>
                  );
                }
                return (
                  <>
                    {/* Mobile Callback Cards */}
                    <div className="space-y-3 md:hidden">
                      {allCallbacks.map((cb) => {
                        const isPending =
                          cb.activities[0]?.activityType === "callback_requested" ||
                          cb.stage === "new_lead";
                        const cleanPhone = cb.phone.replace(/[^0-9]/g, "");
                        return (
                          <div
                            key={cb.id}
                            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-bold text-slate-900">{cb.name}</div>
                                <div className="text-[11px] text-slate-500">{cb.phone}</div>
                              </div>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  isPending
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-emerald-100 text-emerald-800"
                                }`}
                              >
                                {isPending ? "Pending" : "Called"}
                              </span>
                            </div>
                            <div className="text-slate-700">
                              <strong>{cb.propertyTitle}</strong> • {formatINR(cb.dealValue)} •{" "}
                              <span className="text-slate-500">Agent: {cb.agentName}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <a
                                href={`tel:${cb.phone}`}
                                className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white"
                              >
                                <Phone className="h-3.5 w-3.5" /> Call
                              </a>
                              <a
                                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                  `Hi ${cb.name}, following up on your callback request for ${cb.propertyTitle} on Hyderabad RealEstate.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#16a34a] py-2 text-xs font-bold text-white"
                              >
                                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                              </a>
                              <button
                                type="button"
                                onClick={() => setSelectedLead(cb)}
                                className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800"
                              >
                                Open Lead
                              </button>
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`/api/leads/${cb.id}/activities`, {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        activityType: "note",
                                        message: `Called customer back (${cb.phone})`,
                                      }),
                                    });
                                    if (cb.stage === "new_lead") {
                                      await fetch(`/api/leads/${cb.id}`, {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ stage: "contacted" }),
                                      });
                                    }
                                    await refreshLeads();
                                    showToast(`Marked callback handled for ${cb.name}`);
                                  }}
                                  className="rounded-lg bg-[#0f172a] py-2 text-xs font-bold text-white"
                                >
                                  Mark Called
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Callback Table */}
                    <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5">Client</th>
                          <th className="py-2.5">Property Interested</th>
                          <th className="py-2.5">Assigned Executive</th>
                          <th className="py-2.5">Status</th>
                          <th className="py-2.5 text-right">Contact &amp; Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {allCallbacks.map((cb) => {
                          const isPending =
                            cb.activities[0]?.activityType === "callback_requested" ||
                            cb.stage === "new_lead";
                          const cleanPhone = cb.phone.replace(/[^0-9]/g, "");
                          return (
                            <tr key={cb.id} className="hover:bg-slate-50">
                              <td className="py-3">
                                <div className="font-bold text-slate-900">{cb.name}</div>
                                <div className="text-[11px] text-slate-500">{cb.phone}</div>
                              </td>
                              <td className="py-3">
                                <div className="font-semibold text-slate-800">{cb.propertyTitle}</div>
                                <div className="text-[11px] text-slate-500">
                                  {formatINR(cb.dealValue)}
                                </div>
                              </td>
                              <td className="py-3 font-medium text-slate-700">{cb.agentName}</td>
                              <td className="py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                    isPending
                                      ? "bg-amber-100 text-amber-900"
                                      : "bg-emerald-100 text-emerald-800"
                                  }`}
                                >
                                  {isPending ? "Pending Callback" : "Called / Handled"}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <a
                                    href={`tel:${cb.phone}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    <Phone className="h-3 w-3" /> Call
                                  </a>
                                  <a
                                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                      `Hi ${cb.name}, following up on your callback request for ${cb.propertyTitle} on Hyderabad RealEstate.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#16a34a] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    <MessageCircle className="h-3 w-3" /> WhatsApp
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedLead(cb)}
                                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    Details
                                  </button>
                                  {isPending && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await fetch(`/api/leads/${cb.id}/activities`, {
                                          method: "POST",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({
                                            activityType: "note",
                                            message: `Called customer back (${cb.phone})`,
                                          }),
                                        });
                                        if (cb.stage === "new_lead") {
                                          await fetch(`/api/leads/${cb.id}`, {
                                            method: "PATCH",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ stage: "contacted" }),
                                          });
                                        }
                                        await refreshLeads();
                                        showToast(`Marked callback handled for ${cb.name}`);
                                      }}
                                      className="rounded-lg bg-[#0f172a] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                                    >
                                      Mark Called
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 2: PROPERTIES & LISTINGS */}
          {activeTab === "properties" && user.role === "super_admin" && (
            <PropertyListingStudio
              properties={propertiesList}
              agents={salesAgents}
              onPropertyCreated={(prop, newUnits) => {
                setPropertiesList((prev) => [prop, ...prev]);
                setUnitsList((prev) => [...prev, ...newUnits]);
                setSelectedMatrixPropId(prop.id);
              }}
              onPropertyUpdated={(prop) => {
                setPropertiesList((prev) => prev.map((p) => (p.id === prop.id ? prop : p)));
              }}
              onPropertyDeleted={(id) => {
                setPropertiesList((prev) => prev.filter((p) => p.id !== id));
                setUnitsList((prev) => prev.filter((u) => u.propertyId !== id));
              }}
            />
          )}

          {/* TAB 3: UNIT INVENTORY MATRIX */}
          {activeTab === "matrix" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Two-Way Live Unit Inventory Matrix
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any unit tile to block for a lead, mark sold, or release back to storefront.
                    </p>
                  </div>

                  <select
                    value={selectedMatrixPropId}
                    onChange={(e) => {
                      setSelectedMatrixPropId(e.target.value);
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

                {selectedMatrixProp && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
                    <span>
                      Tower/Phase: <strong>{matrixUnits[0]?.towerOrPhase || "Tower A"}</strong>
                    </span>
                    <span className="font-bold text-emerald-700">
                      Live Storefront Count: {selectedMatrixProp.availableUnitsCount} Available /{" "}
                      {selectedMatrixProp.totalUnitsCount} Total
                    </span>
                  </div>
                )}

                <div className="mt-4 space-y-2">
                  {matrixFloors.map((floor) => {
                    const rowLabel =
                      selectedMatrixProp?.propertyType === "villa" ||
                      selectedMatrixProp?.propertyType === "plot" ||
                      selectedMatrixProp?.propertyType === "independent_house"
                        ? `Row ${floor}`
                        : `Floor ${floor}`;
                    return (
                    <div key={floor} className="flex items-center gap-3">
                      <span className="w-16 shrink-0 text-xs font-bold text-slate-500">
                        {rowLabel}
                      </span>
                      <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                        {matrixUnits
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
                                <div className="font-sans text-[10px] font-semibold uppercase opacity-90">
                                  {u.status}
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>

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
                        {leadsList.map((l) => (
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

          {/* TAB 4: SITE VISIT REQUESTS + CALENDAR */}
          {activeTab === "visits" && (() => {
            const roleScopedVisits =
              user.role === "super_admin"
                ? calendarAgentFilter === "all"
                  ? visitsList
                  : visitsList.filter((v) => v.assignedAgentId === calendarAgentFilter)
                : visitsList.filter((v) => !v.assignedAgentId || v.assignedAgentId === user.id);

            const upcomingTotal = roleScopedVisits.filter((v) => v.status === "scheduled").length;
            const completedTotal = roleScopedVisits.filter((v) => v.status === "completed").length;
            const cancelledTotal = roleScopedVisits.filter((v) => v.status === "cancelled").length;

            const filteredVisits = roleScopedVisits.filter((v) => {
              if (selectedCalendarDate && !v.visitDate.includes(selectedCalendarDate)) return false;
              if (visitStatusFilter !== "all" && v.status !== visitStatusFilter) return false;
              return true;
            });

            return (
            <div className="space-y-4">
              {/* 14-Day Interactive Site Visit Availability Calendar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        Site Visit Availability Calendar (Next 14 Days)
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {user.role === "super_admin" ? "All Agents' Visits" : `My Visits (${user.name})`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Click any date to inspect scheduled &amp; completed visits.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {user.role === "super_admin" && (
                      <select
                        value={calendarAgentFilter}
                        onChange={(e) => setCalendarAgentFilter(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        <option value="all">All Sales Agents</option>
                        {salesAgents.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {selectedCalendarDate && (
                      <button
                        type="button"
                        onClick={() => setSelectedCalendarDate(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Show All Dates
                      </button>
                    )}
                  </div>
                </div>

                {/* Upcoming vs Completed Summary Pills */}
                <div className="mb-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setVisitStatusFilter(visitStatusFilter === "scheduled" ? "all" : "scheduled")
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                      visitStatusFilter === "scheduled"
                        ? "bg-blue-600 text-white"
                        : "bg-blue-50 text-blue-800 hover:bg-blue-100"
                    }`}
                  >
                    <span>{upcomingTotal} Upcoming</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setVisitStatusFilter(visitStatusFilter === "completed" ? "all" : "completed")
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                      visitStatusFilter === "completed"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    <span>{completedTotal} Completed</span>
                  </button>
                  {cancelledTotal > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setVisitStatusFilter(visitStatusFilter === "cancelled" ? "all" : "cancelled")
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                        visitStatusFilter === "cancelled"
                          ? "bg-rose-600 text-white"
                          : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                      }`}
                    >
                      <span>{cancelledTotal} Cancelled</span>
                    </button>
                  )}
                  {visitStatusFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setVisitStatusFilter("all")}
                      className="text-[11px] font-semibold text-slate-500 underline hover:text-slate-800"
                    >
                      Reset filter
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
                  {Array.from({ length: 14 }).map((_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() + i);
                    const dateToken = d.toLocaleDateString("en-IN", {
                      month: "short",
                      day: "numeric",
                    });
                    const weekday = d.toLocaleDateString("en-IN", { weekday: "short" });
                    const dayAll = roleScopedVisits.filter((v) =>
                      v.visitDate.includes(dateToken)
                    );
                    const upcomingCount = dayAll.filter((v) => v.status === "scheduled").length;
                    const completedCount = dayAll.filter((v) => v.status === "completed").length;
                    const isSelected = selectedCalendarDate === dateToken;
                    const previewNames = Array.from(
                      new Set(
                        dayAll
                          .filter((v) => v.status !== "cancelled")
                          .map((v) =>
                            user.role === "super_admin"
                              ? v.agentName.split(" ")[0]
                              : v.leadName.split(" ")[0]
                          )
                      )
                    ).slice(0, 2);

                    return (
                      <button
                        key={dateToken}
                        type="button"
                        onClick={() =>
                          setSelectedCalendarDate(isSelected ? null : dateToken)
                        }
                        className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                          isSelected
                            ? "border-blue-600 bg-blue-50 ring-2 ring-blue-200"
                            : "border-slate-200 bg-slate-50 hover:bg-white"
                        }`}
                      >
                        <div>
                          <div className="text-[10px] font-semibold uppercase text-slate-500">
                            {i === 0 ? "Today" : i === 1 ? "Tomorrow" : weekday}
                          </div>
                          <div className="text-xs font-extrabold text-slate-900">{dateToken}</div>
                        </div>

                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {upcomingCount === 0 && completedCount === 0 ? (
                            <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              All Open
                            </span>
                          ) : (
                            <>
                              {upcomingCount > 0 && (
                                <span className="inline-block rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  {upcomingCount} Upcoming
                                </span>
                              )}
                              {completedCount > 0 && (
                                <span className="inline-block rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  {completedCount} Done
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        {previewNames.length > 0 && (
                          <div className="mt-1 truncate text-[10px] font-medium text-slate-500">
                            {previewNames.join(", ")}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Site Visit Requests Table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Site Visit Requests{" "}
                      {selectedCalendarDate
                        ? `(${selectedCalendarDate} • ${filteredVisits.length})`
                        : `(${filteredVisits.length})`}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Booked slots are locked on the storefront. Cancelling frees the slot immediately.
                    </p>
                  </div>
                  {user.role === "super_admin" && (
                    <button
                      type="button"
                      onClick={() => setBookSlotModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Book / Block Slot
                    </button>
                  )}
                </div>

                {/* Mobile Site Visit Cards */}
                <div className="mt-4 space-y-3 md:hidden">
                  {filteredVisits.map((v) => {
                      const cleanPhone = v.leadPhone.replace(/[^0-9]/g, "");
                      return (
                        <div
                          key={v.id}
                          className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-slate-900">{v.leadName}</div>
                              <div className="text-[11px] text-slate-500">{v.leadPhone}</div>
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                v.status === "completed"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : v.status === "cancelled"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {v.status}
                            </span>
                          </div>
                          <div className="text-slate-700">
                            <strong>{v.propertyTitle}</strong>
                            <div className="mt-0.5 text-[11px] font-semibold text-blue-700">
                              📅 {v.visitDate} • {v.timeSlot}
                            </div>
                            <div className="text-[11px] text-slate-500">Agent: {v.agentName}</div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <a
                              href={`tel:${v.leadPhone}`}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white"
                            >
                              <Phone className="h-3.5 w-3.5" /> Call
                            </a>
                            <a
                              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                `Hi ${v.leadName}, confirming your site visit for ${v.propertyTitle} on ${v.visitDate} (${v.timeSlot}).`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#16a34a] py-2 text-xs font-bold text-white"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingVisit(v);
                                setEditVisitForm({
                                  visitDate: v.visitDate,
                                  timeSlot: v.timeSlot,
                                  visitMode: v.visitMode,
                                  status: v.status,
                                });
                              }}
                              className="rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800"
                            >
                              Edit / Reschedule
                            </button>
                            {v.status === "scheduled" ? (
                              <button
                                type="button"
                                onClick={() => handleVisitStatus(v.id, "cancelled")}
                                className="rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-700"
                              >
                                Cancel Slot
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleDeleteVisit(v.id)}
                                className="rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-700"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* Desktop Site Visit Table */}
                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5">Client</th>
                        <th className="py-2.5">Property</th>
                        <th className="py-2.5">Date &amp; Slot</th>
                        <th className="py-2.5">Mode</th>
                        <th className="py-2.5">Agent</th>
                        <th className="py-2.5">Status</th>
                        <th className="py-2.5 text-right">Contact &amp; Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredVisits.map((v) => {
                          const cleanPhone = v.leadPhone.replace(/[^0-9]/g, "");
                          return (
                            <tr key={v.id} className="hover:bg-slate-50">
                              <td className="py-3">
                                <div className="font-bold text-slate-900">{v.leadName}</div>
                                <div className="text-[11px] text-slate-500">{v.leadPhone}</div>
                              </td>
                              <td className="py-3 font-medium text-slate-800">{v.propertyTitle}</td>
                              <td className="py-3">
                                <div className="font-semibold text-slate-900">{v.visitDate}</div>
                                <div className="text-[11px] text-slate-500">{v.timeSlot}</div>
                              </td>
                              <td className="py-3 text-slate-700">Site Visit</td>
                              <td className="py-3 text-slate-700">{v.agentName}</td>
                              <td className="py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                    v.status === "completed"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : v.status === "cancelled"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-blue-100 text-blue-800"
                                  }`}
                                >
                                  {v.status}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <a
                                    href={`tel:${v.leadPhone}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    <Phone className="h-3 w-3" /> Call
                                  </a>
                                  <a
                                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                      `Hi ${v.leadName}, confirming your site visit for ${v.propertyTitle} on ${v.visitDate} (${v.timeSlot}).`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#16a34a] px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    <MessageCircle className="h-3 w-3" /> WA
                                  </a>
                                  {v.status === "scheduled" && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleVisitStatus(v.id, "completed")}
                                        className="rounded-lg bg-[#0f172a] px-2 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                                      >
                                        Complete
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleVisitStatus(v.id, "cancelled")}
                                        className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingVisit(v);
                                      setEditVisitForm({
                                        visitDate: v.visitDate,
                                        timeSlot: v.timeSlot,
                                        visitMode: v.visitMode,
                                        status: v.status,
                                      });
                                    }}
                                    title="Edit / Reschedule Visit"
                                    className="rounded-lg border border-slate-200 p-1 text-slate-700 hover:bg-slate-100"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVisit(v.id)}
                                    title="Delete Visit"
                                    className="rounded-lg border border-red-200 p-1 text-red-600 hover:bg-red-50"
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
            </div>
            );
          })()}

          {/* TAB 5: AGENTS & PERFORMANCE */}
          {activeTab === "agents" && user.role === "super_admin" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Sales Agents & Team Performance ({agentsList.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Create Sales Agent credentials and monitor live lead conversion rates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNewAgentModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3.5 py-2 text-xs font-bold text-white"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add Sales Agent
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5">Agent</th>
                      <th className="py-2.5">Assigned Leads</th>
                      <th className="py-2.5">Site Visits</th>
                      <th className="py-2.5">Closed Won</th>
                      <th className="py-2.5">Pipeline Value</th>
                      <th className="py-2.5">Conv %</th>
                      <th className="py-2.5">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {agentsList.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="py-3">
                          <div className="font-bold text-slate-900">{a.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {a.email} {a.phone ? `• ${a.phone}` : ""}
                          </div>
                        </td>
                        <td className="py-3 font-semibold">{a.totalLeads}</td>
                        <td className="py-3">{a.siteVisits}</td>
                        <td className="py-3 font-bold text-emerald-700">{a.closedWon}</td>
                        <td className="py-3 font-bold">{formatINR(a.pipelineValue)}</td>
                        <td className="py-3 font-bold">{a.conversionRate}%</td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleAgentActive(a)}
                            className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                              a.isActive
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {a.isActive ? "Active" : "Inactive"}
                          </button>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAgentId(a.id);
                                setNewAgentForm({
                                  name: a.name,
                                  email: a.email,
                                  phone: a.phone || "",
                                  password: "",
                                });
                                setNewAgentModal(true);
                              }}
                              title="Edit Agent"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAgent(a)}
                              title="Delete Agent"
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: ANALYTICS & ATTRIBUTION */}
          {activeTab === "analytics" && analytics && (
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
                  Most-Viewed & Most-Compared Properties
                </h3>
                <div className="space-y-2 text-xs">
                  {analytics.topProperties.map((tp) => (
                    <div
                      key={tp.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5"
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
          )}
          {/* TAB 7: SETTINGS (CHANGE PASSWORD) */}
          {activeTab === "settings" && (
            <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Account Settings & Password</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Signed in as <strong>{user.email}</strong> ({user.role.replace("_", " ")})
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPwdMsg(null);
                  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
                    setPwdMsg({ type: "err", text: "New passwords do not match." });
                    return;
                  }
                  const res = await fetch("/api/auth/change-password", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      currentPassword: pwdForm.currentPassword,
                      newPassword: pwdForm.newPassword,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setPwdMsg({ type: "err", text: data.error || "Failed to update password" });
                    return;
                  }
                  setPwdMsg({ type: "ok", text: "Password updated successfully!" });
                  setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                }}
                className="mt-4 space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={pwdForm.currentPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={pwdForm.newPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={pwdForm.confirmPassword}
                    onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                {pwdMsg && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                      pwdMsg.type === "ok"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {pwdMsg.text}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#0f172a] py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Change Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (for Sales Agents & Admin on Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 py-2 text-[11px] font-semibold text-slate-600 backdrop-blur-md md:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("pipeline")}
          className={`flex flex-col items-center gap-0.5 px-3 py-0.5 ${
            activeTab === "pipeline" ? "text-blue-600 font-bold" : ""
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Leads</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("callbacks")}
          className={`relative flex flex-col items-center gap-0.5 px-3 py-0.5 ${
            activeTab === "callbacks" ? "text-blue-600 font-bold" : ""
          }`}
        >
          <PhoneCall className="h-4 w-4" />
          <span>Callbacks</span>
          {pendingCallbacksCount > 0 && (
            <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-[#0f172a]">
              {pendingCallbacksCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("visits")}
          className={`relative flex flex-col items-center gap-0.5 px-3 py-0.5 ${
            activeTab === "visits" ? "text-blue-600 font-bold" : ""
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Visits</span>
          {scheduledVisitsCount > 0 && (
            <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
              {scheduledVisitsCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center gap-0.5 px-3 py-0.5 ${
            mobileMenuOpen ? "text-blue-600 font-bold" : ""
          }`}
        >
          <Menu className="h-4 w-4" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Lead Slide-Over Drawer */}
      <LeadDrawer
        lead={selectedLead}
        units={unitsList}
        salesAgents={salesAgents}
        isSuperAdmin={user.role === "super_admin"}
        onClose={() => setSelectedLead(null)}
        onLeadUpdated={refreshLeads}
      />

      <CommissionSplitModal
        lead={commissionLead}
        onClose={() => setCommissionLead(null)}
        onSaved={() => {
          showToast("Commission payout split saved!");
          refreshLeads();
        }}
      />

      {/* Production New Lead Modal */}
      {newLeadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreateLead}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-slate-900">Create New CRM Lead</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Customer Name *"
                value={newLeadForm.name}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="tel"
                required
                placeholder="Phone (+91...) *"
                value={newLeadForm.phone}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="email"
              placeholder="Email (optional)"
              value={newLeadForm.email}
              onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newLeadForm.propertyId}
                onChange={(e) => {
                  const prop = propertiesList.find((p) => p.id === e.target.value);
                  setNewLeadForm({
                    ...newLeadForm,
                    propertyId: e.target.value,
                    dealValue: prop ? String(prop.basePrice) : newLeadForm.dealValue,
                    assignedAgentId: prop?.assignedAgentId || newLeadForm.assignedAgentId,
                  });
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                {propertiesList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Deal Value (INR)"
                value={newLeadForm.dealValue}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, dealValue: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newLeadForm.stage}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, stage: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                {PIPELINE_COLUMNS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                value={newLeadForm.leadSource}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, leadSource: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                <option value="manual">Phone Call / Walk-in</option>
                <option value="callback">Callback Request</option>
                <option value="whatsapp_cart">WhatsApp Inquiry</option>
                <option value="site_visit">Site Visit</option>
              </select>
            </div>
            {user.role === "super_admin" && salesAgents.length > 0 && (
              <select
                value={newLeadForm.assignedAgentId}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, assignedAgentId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                <option value="">Auto-Assign Sales Executive</option>
                {salesAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    Assign: {a.name}
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="datetime-local"
                value={newLeadForm.nextFollowupAt}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, nextFollowupAt: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Initial Note..."
                value={newLeadForm.note}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, note: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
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

      {/* Edit / Reschedule Site Visit Modal */}
      {editingVisit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch(`/api/site-visits/${editingVisit.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(editVisitForm),
              });
              const data = await res.json();
              if (!res.ok) {
                showToast(`Error: ${data.error || "Could not reschedule"}`);
                return;
              }
              setEditingVisit(null);
              showToast(`Updated visit for ${editingVisit.leadName}`);
              await refreshLeads();
            }}
            className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Edit / Reschedule Site Visit ({editingVisit.leadName})
            </h3>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Visit Date</label>
              <select
                value={editVisitForm.visitDate}
                onChange={(e) => setEditVisitForm({ ...editVisitForm, visitDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {!Array.from({ length: 14 }).some((_, i) => {
                  const d = new Date();
                  d.setDate(d.getDate() + i);
                  const lbl = d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
                  return (i === 1 ? `Tomorrow, ${lbl}` : lbl) === editVisitForm.visitDate;
                }) && (
                  <option value={editVisitForm.visitDate}>{editVisitForm.visitDate}</option>
                )}
                {Array.from({ length: 14 }).map((_, i) => {
                  const d = new Date();
                  d.setDate(d.getDate() + i);
                  const lbl = d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
                  const val = i === 1 ? `Tomorrow, ${lbl}` : lbl;
                  return (
                    <option key={val} value={val}>
                      {val}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Time Slot</label>
              <select
                value={editVisitForm.timeSlot}
                onChange={(e) => setEditVisitForm({ ...editVisitForm, timeSlot: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="10:00 AM - 11:30 AM">10:00 AM - 11:30 AM</option>
                <option value="11:30 AM - 01:00 PM">11:30 AM - 01:00 PM</option>
                <option value="02:30 PM - 04:00 PM">02:30 PM - 04:00 PM</option>
                <option value="04:30 PM - 06:00 PM">04:30 PM - 06:00 PM</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={editVisitForm.status}
                onChange={(e) => setEditVisitForm({ ...editVisitForm, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingVisit(null)}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0f172a] py-2 text-xs font-bold text-white"
              >
                Save Slot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Book / Block Site Visit Slot Modal */}
      {bookSlotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/site-visits", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(slotForm),
              });
              const data = await res.json();
              if (!res.ok) {
                showToast(`Error: ${data.error || "Slot already booked"}`);
                return;
              }
              setBookSlotModal(false);
              setSlotForm({ ...slotForm, name: "", phone: "" });
              showToast("Site visit slot booked!");
              await refreshLeads();
            }}
            className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-slate-900">Book / Block Site Visit Slot</h3>
            <select
              value={slotForm.propertyId}
              onChange={(e) => setSlotForm({ ...slotForm, propertyId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              {propertiesList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Date (e.g. Tomorrow, Tue, 15 Dec)"
              value={slotForm.visitDate}
              onChange={(e) => setSlotForm({ ...slotForm, visitDate: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={slotForm.timeSlot}
              onChange={(e) => setSlotForm({ ...slotForm, timeSlot: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="10:00 AM - 11:30 AM">10:00 AM - 11:30 AM</option>
              <option value="11:30 AM - 01:00 PM">11:30 AM - 01:00 PM</option>
              <option value="02:30 PM - 04:00 PM">02:30 PM - 04:00 PM</option>
              <option value="04:30 PM - 06:00 PM">04:30 PM - 06:00 PM</option>
            </select>
            <input
              type="text"
              required
              placeholder="Client Name"
              value={slotForm.name}
              onChange={(e) => setSlotForm({ ...slotForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Client Phone (+91...)"
              value={slotForm.phone}
              onChange={(e) => setSlotForm({ ...slotForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookSlotModal(false)}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0f172a] py-2 text-xs font-bold text-white"
              >
                Confirm Slot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New / Edit Agent Modal */}
      {newAgentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSaveAgent}
            className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-slate-900">
              {editingAgentId ? "Edit Sales Agent" : "Create Sales Agent Account"}
            </h3>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={newAgentForm.name}
              onChange={(e) => setNewAgentForm({ ...newAgentForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="email"
              required
              placeholder="Work Email"
              value={newAgentForm.email}
              onChange={(e) => setNewAgentForm({ ...newAgentForm, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              placeholder="Phone (+91...)"
              value={newAgentForm.phone}
              onChange={(e) => setNewAgentForm({ ...newAgentForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="password"
              required={!editingAgentId}
              placeholder={editingAgentId ? "New Password (leave blank to keep)" : "Initial Password"}
              value={newAgentForm.password}
              onChange={(e) => setNewAgentForm({ ...newAgentForm, password: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setNewAgentModal(false);
                  setEditingAgentId(null);
                }}
                className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0f172a] py-2 text-xs font-bold text-white"
              >
                {editingAgentId ? "Save Changes" : "Create Agent"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
