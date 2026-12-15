"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShoppingCart,
} from "lucide-react";
import { estimatePropertyEMI, formatINR, formatNumberIN } from "@/lib/format";
import { calculateTelanganaCostSheet } from "@/lib/telangana-cost";
import { useShortlist } from "@/components/ShortlistProvider";
import type { PropertyItem } from "@/types/propmart";

interface BuyBoxProps {
  property: PropertyItem;
}

const TIME_SLOTS = [
  "10:00 AM - 11:30 AM",
  "11:30 AM - 01:00 PM",
  "02:30 PM - 04:00 PM",
  "04:30 PM - 06:00 PM",
];

function getNext14Days() {
  const days: string[] = [];
  const base = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const label = d.toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    days.push(i === 1 ? `Tomorrow, ${label}` : label);
  }
  return days;
}

export function BuyBox({ property }: BuyBoxProps) {
  const days = getNext14Days();
  const { compareIds, toggleCompare } = useShortlist();
  const [visitDate, setVisitDate] = useState(days[1]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("propmart_buyer");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) setName(parsed.name);
        if (parsed.phone) setPhone(parsed.phone);
      }
    } catch {
      // ignore
    }
  }, []);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [costSheetOpen, setCostSheetOpen] = useState(false);
  const [error, setError] = useState("");
  const [callbackSuccess, setCallbackSuccess] = useState(false);

  const loadAvailability = async (dateVal: string) => {
    try {
      const res = await fetch(
        `/api/site-visits/availability?propertyId=${encodeURIComponent(property.id)}&visitDate=${encodeURIComponent(dateVal)}`
      );
      if (res.ok) {
        const data = await res.json();
        const taken: string[] = data.bookedSlots || [];
        setBookedSlots(taken);
        if (taken.includes(timeSlot)) {
          const firstOpen = TIME_SLOTS.find((s) => !taken.includes(s));
          if (firstOpen) setTimeSlot(firstOpen);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAvailability(visitDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitDate, property.id]);

  const emi = estimatePropertyEMI(property.basePrice);
  const isShortlisted = compareIds.includes(property.id);
  const costSheet = calculateTelanganaCostSheet({
    agreementValue: property.basePrice,
    govtGuidelineValue: property.govtGuidelineValue,
    jurisdiction: property.jurisdiction,
    hasOc: property.hasOc,
    superBuiltupSqft: property.superBuiltupSqft,
    monthlyMaintenance: property.monthlyMaintenance,
    carParkingFee: property.carParkingFee,
    clubhouseFee: property.clubhouseFee,
    corpusFundPerSqft: property.corpusFundPerSqft,
    legalCharges: property.legalCharges,
  });

  const getUtms = () => {
    const params = new URLSearchParams(window.location.search);
    return {
      utmSource: params.get("utm_source"),
      utmMedium: params.get("utm_medium"),
      utmCampaign: params.get("utm_campaign"),
    };
  };

  const handleBookVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBookingLoading(true);
    try {
      const res = await fetch("/api/site-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property.id,
          visitDate,
          timeSlot,
          visitMode: "in_person",
          name,
          phone,
          ...getUtms(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not book slot");
        return;
      }
      localStorage.setItem("propmart_buyer", JSON.stringify({ name, phone }));
      setBookingSuccess(`Slot confirmed for ${visitDate} (${timeSlot})`);
      await loadAvailability(visitDate);
    } catch {
      setError("Network error");
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCallback = async () => {
    if (!name.trim() || !phone.trim()) {
      setError("Please enter your Name and Phone above, then click Request Callback.");
      return;
    }
    setError("");
    localStorage.setItem("propmart_buyer", JSON.stringify({ name, phone }));
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        propertyId: property.id,
        leadSource: "callback",
        note: `Requested instant callback for ${property.title}`,
        ...getUtms(),
      }),
    });
    if (res.ok) {
      setCallbackSuccess(true);
    } else {
      setError("Could not submit callback request. Please check your phone number.");
    }
  };

  const agentPhoneClean = property.assignedAgent?.phone
    ? property.assignedAgent.phone.replace(/[^0-9]/g, "")
    : "";

  const mapsHref =
    property.mapsUrl && !property.mapsUrl.includes("goo.gl")
      ? property.mapsUrl
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          property.address || `${property.title}, ${property.locality}, Hyderabad`
        )}`;

  const handleShareWhatsApp = () => {
    const pageUrl = window.location.href;
    const text = `Check out *${property.title}* (${property.bhkConfig} • ${formatINR(
      property.basePrice
    )}) in ${property.locality} on Hyderabad RealEstate:\n${pageUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const agentWhatsAppHref = agentPhoneClean
    ? `https://wa.me/${agentPhoneClean}?text=${encodeURIComponent(
        `Hi ${property.assignedAgent?.name}, I would like more details about ${property.title} (${formatINR(property.basePrice)}).`
      )}`
    : null;

  return (
    <>
      <aside className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
        <div className="border-b border-slate-100 pb-3.5">
          <div className="text-xs font-medium text-slate-500">Price:</div>
          <div className="mt-0.5 text-2xl font-extrabold text-slate-950">
            {formatINR(property.basePrice)}
          </div>
          <div className="text-xs text-slate-500">
            ₹{formatNumberIN(property.pricePerSqft)} / sq.ft
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-800">
            EMI starts at {formatINR(emi)}/mo
          </div>

          {/* Telangana All-Inclusive Cost Sheet Accordion */}
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setCostSheetOpen(!costSheetOpen)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-bold text-slate-900"
            >
              <span>
                All-Inclusive On-Road: <span className="text-emerald-700">{formatINR(costSheet.allInclusiveTotal)}</span>
              </span>
              {costSheetOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" />
              )}
            </button>
            {costSheetOpen && (
              <div className="space-y-1 border-t border-slate-200 px-3 py-2.5 text-[11px] text-slate-700">
                <div className="flex justify-between">
                  <span>Base Agreement Value</span>
                  <span className="font-semibold">{formatINR(costSheet.agreementValue)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Jurisdiction ({costSheet.jurisdictionLabel})</span>
                  <span>Guideline: {formatINR(costSheet.govtGuidelineValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Stamp Duty (5.5%)</span>
                  <span>{formatINR(costSheet.stampDuty)}</span>
                </div>
                {costSheet.transferDuty > 0 && (
                  <div className="flex justify-between">
                    <span>Transfer Duty (1.5%)</span>
                    <span>{formatINR(costSheet.transferDuty)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Registration ({costSheet.transferDuty > 0 ? "0.5%" : "2.0%"}) + Mutation (0.1%)</span>
                  <span>{formatINR(costSheet.registrationFee + costSheet.mutationFee + costSheet.userCharges)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({costSheet.gstRatePct}% {property.hasOc ? "• OC Received" : ""})</span>
                  <span>{formatINR(costSheet.gstAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Parking + Clubhouse + Corpus</span>
                  <span>{formatINR(costSheet.carParkingFee + costSheet.clubhouseFee + costSheet.corpusFund)}</span>
                </div>
                <div className="flex justify-between">
                  <span>24m Maintenance + Legal</span>
                  <span>{formatINR(costSheet.advanceMaintenance24m + costSheet.legalCharges)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-extrabold text-slate-950">
                  <span>Total On-Road Price</span>
                  <span>{formatINR(costSheet.allInclusiveTotal)}</span>
                </div>
              </div>
            )}
          </div>

          <div
            className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              property.availableUnitsCount > 0
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {property.availableUnitsCount > 0
                ? `In Stock — ${property.availableUnitsCount} Units Remaining`
                : "Sold Out — Join Waitlist"}
            </span>
          </div>
        </div>

        <form onSubmit={handleBookVisit} className="mt-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Schedule Site Visit (Slot Booking)
          </h3>

          {/* Date Selector (14 days) */}
          <div>
            <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Select Date (Next 14 Days)
            </label>
            <select
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
            >
              {days.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Time Slot Pills */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Time Slot
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {TIME_SLOTS.map((slot) => {
                const isBooked = bookedSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isBooked}
                    onClick={() => setTimeSlot(slot)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                      isBooked
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                        : timeSlot === slot
                        ? "border-[#0f172a] bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {slot} {isBooked ? "(Booked)" : ""}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Buyer Name & Phone */}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Phone (+91...)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          {bookingSuccess && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
              {bookingSuccess}
            </div>
          )}
          {callbackSuccess && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs font-semibold text-blue-800">
              Callback scheduled! Our advisor will call you shortly.
            </div>
          )}

          <button
            type="submit"
            disabled={bookingLoading}
            className="w-full rounded-lg bg-[#f59e0b] py-2.5 text-xs font-bold text-[#0f172a] shadow-sm transition hover:bg-amber-400 disabled:opacity-60"
          >
            {bookingLoading ? "Securing Slot..." : "Book Site Visit (Secure Slot)"}
          </button>
        </form>

        <div className="mt-2.5 space-y-2">
          <button
            type="button"
            onClick={handleCallback}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Request Callback
          </button>
        </div>

        <div className="mt-2.5">
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            <MapPin className="h-3.5 w-3.5" />
            Open Location in Google Maps
          </a>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3 text-center text-[11px] text-slate-600">
          {property.assignedAgent ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span>
                Sales Executive:{" "}
                <strong className="text-slate-900">{property.assignedAgent.name}</strong>
              </span>
              {property.assignedAgent.phone && (
                <a
                  href={`tel:${property.assignedAgent.phone}`}
                  className="font-bold text-blue-600 hover:underline"
                >
                  📞 {property.assignedAgent.phone}
                </a>
              )}
              {agentWhatsAppHref && (
                <a
                  href={agentWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-emerald-700 hover:underline"
                >
                  💬 Chat
                </a>
              )}
            </div>
          ) : (
            <div>
              Sold by <strong>{property.developerName}</strong> •{" "}
              <span className="font-semibold text-emerald-700">Hyderabad RealEstate Verified</span>
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold ${
              isShortlisted
                ? "border-[#0f172a] bg-[#0f172a] text-white"
                : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {isShortlisted ? "Shortlisted" : "Shortlist to Cart"}
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Share via WhatsApp
          </button>
        </div>
      </aside>
    </>
  );
}
