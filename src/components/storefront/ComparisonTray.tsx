"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GitCompareArrows, MessageCircle, X } from "lucide-react";
import { useShortlist } from "@/components/ShortlistProvider";
import { formatINR } from "@/lib/format";
import type { PropertyItem } from "@/types/propmart";

interface ComparisonTrayProps {
  allProperties: PropertyItem[];
}

export function ComparisonTray({ allProperties }: ComparisonTrayProps) {
  const router = useRouter();
  const { compareIds, removeCompare, clearCompare } = useShortlist();
  const [loadingShare, setLoadingShare] = useState(false);

  const selected = compareIds
    .map((id) => allProperties.find((p) => p.id === id))
    .filter((p): p is PropertyItem => Boolean(p));

  if (selected.length === 0) return null;

  const handleCompare = async () => {
    if (selected.length < 2) return;
    setLoadingShare(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyIds: selected.map((p) => p.id) }),
      });
      const data = await res.json();
      if (data.compareUrl) {
        router.push(data.compareUrl);
      }
    } finally {
      setLoadingShare(false);
    }
  };

  const handleWhatsAppShare = async () => {
    setLoadingShare(true);
    try {
      let buyer: { name?: string; phone?: string } = {};
      try {
        const saved = localStorage.getItem("propmart_buyer");
        if (saved) buyer = JSON.parse(saved);
      } catch {
        // ignore
      }
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyIds: selected.map((p) => p.id),
          name: buyer.name,
          phone: buyer.phone,
        }),
      });
      const data = await res.json();
      const shareUrl = `${window.location.origin}${data.compareUrl}`;
      const lines = selected
        .map((p, idx) => `${idx + 1}. *${p.title}* — ${formatINR(p.basePrice)} (${p.bhkConfig})`)
        .join("\n");
      const text = encodeURIComponent(
        `Hi! Check out my Hyderabad property shortlist on Hyderabad RealEstate:\n\n${lines}\n\nCompare side-by-side here: ${shareUrl}`
      );
      window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
    } finally {
      setLoadingShare(false);
    }
  };

  return (
    <div
      id="comparison-tray"
      className="fixed bottom-14 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md md:bottom-0"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {selected.map((prop) => {
              const thumb = prop.media.find((m) => m.mediaType === "image")?.url;
              return (
                <div key={prop.id} className="relative h-11 w-14 overflow-hidden rounded-lg border border-slate-200">
                  {thumb && (
                    <img src={thumb} alt={prop.title} className="h-full w-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => removeCompare(prop.id)}
                    className="absolute right-0.5 top-0.5 rounded-full bg-slate-900/75 p-0.5 text-white hover:bg-red-600"
                    aria-label={`Remove ${prop.title}`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">
              {selected.length < 2
                ? "Add 1 more property to compare (1/4)"
                : `Compare Shortlist (${selected.length}/4 selected)`}
            </div>
            <div className="hidden max-w-md truncate text-[11px] text-slate-500 sm:block">
              {selected.map((p) => p.title.split(",")[0]).join(" vs ")}
            </div>
          </div>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-lg px-2 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={loadingShare || selected.length < 2}
            onClick={handleCompare}
            title={selected.length < 2 ? "Select at least 2 properties to compare" : "Compare side-by-side"}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>Compare ({selected.length})</span>
          </button>
          <button
            type="button"
            disabled={loadingShare}
            onClick={handleWhatsAppShare}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 sm:flex-initial"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}
