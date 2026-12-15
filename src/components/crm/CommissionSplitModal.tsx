"use client";

import React, { useState } from "react";
import { CheckCircle2, DollarSign, X } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { LeadItem } from "@/types/propmart";

interface CommissionSplitModalProps {
  lead: LeadItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function CommissionSplitModal({ lead, onClose, onSaved }: CommissionSplitModalProps) {
  const [grossPct, setGrossPct] = useState(2.0);
  const [closingPct, setClosingPct] = useState(50);
  const [presalesName, setPresalesName] = useState("Pre-Sales Desk");
  const [presalesPct, setPresalesPct] = useState(25);
  const [partnerName, setPartnerName] = useState("Direct / None");
  const [partnerPct, setPartnerPct] = useState(25);
  const [saving, setSaving] = useState(false);

  if (!lead) return null;

  const grossAmount = Math.round((lead.dealValue * grossPct) / 100);
  const closingAmt = Math.round((grossAmount * closingPct) / 100);
  const presalesAmt = Math.round((grossAmount * presalesPct) / 100);
  const partnerAmt = Math.round((grossAmount * partnerPct) / 100);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/commissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          propertyId: lead.propertyId,
          dealValue: lead.dealValue,
          grossBrokeragePct: grossPct,
          closingAgentId: lead.assignedAgentId,
          closingAgentPct: closingPct,
          presalesCallerName: presalesName,
          presalesPct,
          channelPartnerName: partnerName,
          channelPartnerPct: partnerPct,
        }),
      });
      if (res.ok) {
        onSaved();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSave}
        className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Closed Won! Commission & Payout Split
              </h3>
              <p className="text-xs text-slate-500">
                {lead.name} • Deal Value: {formatINR(lead.dealValue)}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl bg-emerald-50 p-3 text-xs">
          <div className="flex justify-between font-bold text-emerald-900">
            <span>Gross Brokerage ({grossPct}%)</span>
            <span>{formatINR(grossAmount)}</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-700">
            Milestones: 50% ({formatINR(Math.round(grossAmount / 2))}) on Agreement of Sale • 50% on Registration
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Gross Brokerage %</label>
            <input
              type="number"
              step="0.1"
              value={grossPct}
              onChange={(e) => setGrossPct(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Closing Agent ({lead.agentName}) %
              </label>
              <input
                type="number"
                value={closingPct}
                onChange={(e) => setClosingPct(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
              />
              <span className="text-[10px] text-slate-500">{formatINR(closingAmt)}</span>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Pre-Sales %</label>
              <input
                type="number"
                value={presalesPct}
                onChange={(e) => setPresalesPct(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
              />
              <span className="text-[10px] text-slate-500">{formatINR(presalesAmt)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={presalesName}
              onChange={(e) => setPresalesName(e.target.value)}
              placeholder="Pre-Sales Caller"
              className="rounded-lg border border-slate-300 px-3 py-1.5"
            />
            <input
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="Channel Partner"
              className="rounded-lg border border-slate-300 px-3 py-1.5"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Channel Partner %</label>
            <input
              type="number"
              value={partnerPct}
              onChange={(e) => setPartnerPct(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
            />
            <span className="text-[10px] text-slate-500">{formatINR(partnerAmt)}</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-4 w-4" />
          {saving ? "Recording Payout Split..." : "Save Commission Payout Split"}
        </button>
      </form>
    </div>
  );
}
