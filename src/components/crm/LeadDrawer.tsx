"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  FileDown,
  Lock,
  MessageCircle,
  Phone,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import type { LeadItem, UnitItem } from "@/types/propmart";

interface LeadDrawerProps {
  lead: LeadItem | null;
  units?: UnitItem[];
  salesAgents?: { id: string; name: string; phone: string | null }[];
  isSuperAdmin?: boolean;
  onClose: () => void;
  onLeadUpdated: () => void;
}

const STAGES = [
  { key: "new_lead", label: "New Lead" },
  { key: "contacted", label: "Contacted / Qualified" },
  { key: "site_visit_scheduled", label: "Site Visit Scheduled" },
  { key: "site_visit_done", label: "Site Visit Done" },
  { key: "negotiation", label: "Negotiation / Token" },
  { key: "closed_won", label: "Closed Won" },
  { key: "closed_lost", label: "Closed Lost" },
];

export function LeadDrawer({
  lead,
  units = [],
  salesAgents = [],
  isSuperAdmin = false,
  onClose,
  onLeadUpdated,
}: LeadDrawerProps) {
  const [note, setNote] = useState("");
  const [followupDate, setFollowupDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [quotePdfUrl, setQuotePdfUrl] = useState<string | null>(null);

  if (!lead) return null;

  const propUnits = units.filter((u) => u.propertyId === lead.propertyId);

  const handleStageChange = async (newStage: string) => {
    setSaving(true);
    try {
      await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: newStage }),
      });
      onLeadUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() && !followupDate) return;
    setSaving(true);
    try {
      await fetch(`/api/leads/${lead.id}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityType: "note",
          message: note.trim() || `Scheduled next follow-up for ${followupDate}`,
          nextFollowupAt: followupDate || undefined,
        }),
      });
      setNote("");
      setFollowupDate("");
      onLeadUpdated();
    } finally {
      setSaving(false);
    }
  };

  const sendWhatsAppTemplate = async (templateText: string) => {
    await fetch(`/api/leads/${lead.id}/activities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        activityType: "whatsapp_sent",
        message: `Sent WhatsApp template: "${templateText.slice(0, 60)}..."`,
      }),
    });
    const cleanPhone = lead.phone.replace(/[^0-9]/g, "");
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(templateText)}`,
      "_blank",
      "noopener,noreferrer"
    );
    onLeadUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{lead.name}</h2>
            <p className="text-xs text-slate-500">
              {lead.propertyTitle} •{" "}
              <span className="font-bold text-slate-900">{formatINR(lead.dealValue)}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                Source: {lead.leadSource}
              </span>
              {lead.utmSource && (
                <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                  UTM: {lead.utmSource}
                </span>
              )}
              <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                Agent: {lead.agentName}
              </span>
              {lead.intentScore > 0 && (
                <span
                  className={`rounded px-2 py-0.5 font-bold ${
                    lead.isHotLead
                      ? "bg-rose-100 text-rose-800 ring-1 ring-rose-300"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {lead.isHotLead ? `🔥 ${lead.intentScore}/100 Ready to Close` : `Intent: ${lead.intentScore}/100`}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (!confirm(`Delete lead "${lead.name}"?`)) return;
                setSaving(true);
                try {
                  const res = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
                  if (res.ok) {
                    onClose();
                    onLeadUpdated();
                  }
                } finally {
                  setSaving(false);
                }
              }}
              title="Delete Lead"
              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Quick Actions + Stage Selector */}
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 space-y-3">
          <div className="flex items-center gap-2">
            <a
              href={`tel:${lead.phone}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Phone className="h-3.5 w-3.5" />
              Call {lead.phone}
            </a>
            <button
              type="button"
              onClick={() =>
                sendWhatsAppTemplate(
                  `Hi ${lead.name}, following up from Hyderabad RealEstate regarding ${lead.propertyTitle}. Would you like to confirm your site visit or unit block?`
                )
              }
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Follow-Up
            </button>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Pipeline Stage
            </label>
            <select
              value={lead.stage}
              disabled={saving}
              onChange={(e) => handleStageChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {isSuperAdmin && salesAgents.length > 0 && (
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                Assigned Sales Executive
              </label>
              <select
                value={lead.assignedAgentId || ""}
                disabled={saving}
                onChange={async (e) => {
                  setSaving(true);
                  try {
                    await fetch(`/api/leads/${lead.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ assignedAgentId: e.target.value || null }),
                    });
                    onLeadUpdated();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="">Unassigned</option>
                {salesAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} {a.phone ? `(${a.phone})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* One-Click Branded WhatsApp Quote & Cost Sheet PDF + KYC Deal Room */}
          {lead.propertyId && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                <span>One-Click Branded Quote & Cost Sheet</span>
                <Link
                  href={`/deal-room/${lead.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  <Lock className="h-3 w-3" />
                  KYC Deal Room →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2 py-1.5 text-[11px]"
                >
                  <option value="">Default Unit</option>
                  {propUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.unitNumber} ({u.status})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  placeholder="Discount ₹"
                  className="rounded-lg border border-slate-300 px-2 py-1.5 text-[11px]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      const res = await fetch("/api/quotes", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          leadId: lead.id,
                          propertyId: lead.propertyId,
                          unitId: selectedUnitId || null,
                          discountAmount: Number(discountAmount || 0),
                        }),
                      });
                      if (res.ok) {
                        const data = await res.json();
                        setQuotePdfUrl(data.pdfUrl);
                        const fullUrl = `${window.location.origin}${data.pdfUrl}`;
                        const msg = `Hi ${lead.name}, here is your official Hyderabad RealEstate Cost Sheet & Quote for ${lead.propertyTitle}: ${fullUrl}`;
                        const cleanPhone = lead.phone.replace(/[^0-9]/g, "");
                        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, "_blank");
                        onLeadUpdated();
                      }
                    } finally {
                      setSaving(false);
                    }
                  }}
                  className="flex-1 rounded-lg bg-[#0f172a] py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                >
                  Generate & Send Quote
                </button>
                {quotePdfUrl && (
                  <a
                    href={quotePdfUrl}
                    download
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    PDF
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="flex-1 overflow-y-auto p-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
            Activity Timeline ({lead.activities.length})
          </h3>
          <div className="space-y-3">
            {lead.activities.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900 capitalize">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {act.activityType.replace(/_/g, " ")}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(act.createdAt).toLocaleString("en-IN", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">
                  {String(
                    act.payload?.message ||
                      (act.payload?.from
                        ? `Moved from ${act.payload.from} → ${act.payload.to}`
                        : "Activity logged")
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Add Note & Next Follow-up */}
        <form
          onSubmit={handleAddNote}
          className="border-t border-slate-200 bg-white p-4 space-y-2.5"
        >
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add call note, negotiation update, or site visit feedback..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
              <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="datetime-local"
                value={followupDate}
                onChange={(e) => setFollowupDate(e.target.value)}
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              Save Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
