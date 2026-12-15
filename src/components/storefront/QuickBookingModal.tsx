"use client";

import React, { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, X } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { PropertyItem } from "@/types/propmart";

interface QuickBookingModalProps {
  property: PropertyItem | null;
  onClose: () => void;
}

const TIME_SLOTS = [
  "10:00 AM - 11:30 AM",
  "11:30 AM - 01:00 PM",
  "02:30 PM - 04:00 PM",
  "04:30 PM - 06:00 PM",
];

function getNextDays(count = 7) {
  const days: string[] = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push(
      d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" })
    );
  }
  return days;
}

export function QuickBookingModal({ property, onClose }: QuickBookingModalProps) {
  const days = getNextDays(7);
  const [visitDate, setVisitDate] = useState(days[1]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);

  useEffect(() => {
    if (!property) return;
    fetch(
      `/api/site-visits/availability?propertyId=${encodeURIComponent(property.id)}&visitDate=${encodeURIComponent(visitDate)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.bookedSlots) setBookedSlots(data.bookedSlots);
      })
      .catch(() => {});
  }, [property, visitDate]);

  if (!property) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const params = new URLSearchParams(window.location.search);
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
          utmSource: params.get("utm_source"),
          utmMedium: params.get("utm_medium"),
          utmCampaign: params.get("utm_campaign"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Booking failed");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error while booking slot");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Schedule Site Visit</h3>
            <p className="text-xs text-slate-500">
              {property.title} • {formatINR(property.basePrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h4 className="mt-3 text-base font-bold text-slate-900">Site Visit Confirmed!</h4>
            <p className="mt-1 text-xs text-slate-600">
              Your slot for <strong>{visitDate}</strong> at <strong>{timeSlot}</strong> is booked
              and assigned in Hyderabad RealEstate CRM.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full rounded-lg bg-[#0f172a] py-2.5 text-xs font-bold text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Select Date
              </label>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {days.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setVisitDate(d)}
                    className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      visitDate === d
                        ? "border-[#0f172a] bg-[#0f172a] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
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
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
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

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="tel"
                required
                placeholder="Phone (+91...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#f59e0b] py-2.5 text-xs font-bold text-[#0f172a] shadow-sm hover:bg-amber-400 disabled:opacity-60"
            >
              {submitting ? "Booking Slot..." : "Book Site Visit (Secure Slot)"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
