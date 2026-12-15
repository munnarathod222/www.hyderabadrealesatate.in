"use client";

import React, { useState } from "react";
import { CheckCircle2, FileDown, Lock, X } from "lucide-react";

interface OtpBrochureModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyTitle: string;
}

export function OtpBrochureModal({
  isOpen,
  onClose,
  propertyId,
  propertyTitle,
}: OtpBrochureModalProps) {
  const [step, setStep] = useState<"phone" | "otp" | "unlocked">("phone");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);
  const [brochureUrl, setBrochureUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP");
        return;
      }
      setDevPreviewOtp(data.devPreviewOtp || null);
      setStep("otp");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          code: otp,
          name,
          propertyId,
          utmSource: params.get("utm_source"),
          utmMedium: params.get("utm_medium"),
          utmCampaign: params.get("utm_campaign"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP");
        return;
      }
      setBrochureUrl(data.brochureUrl);
      setStep("unlocked");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-amber-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Download Official Brochure (PDF)</h3>
              <p className="text-[11px] text-slate-500">{propertyTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === "phone" && (
          <form onSubmit={handleSendOtp} className="mt-4 space-y-3">
            <p className="text-xs text-slate-600">
              Verify your phone number via OTP to unlock the floor-plan & pricing brochure PDF.
            </p>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number (+91 98490...)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#f59e0b] py-2.5 text-xs font-bold text-[#0f172a] hover:bg-amber-400"
            >
              {loading ? "Sending OTP..." : "Send Verification OTP"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="mt-4 space-y-3">
            <p className="text-xs text-slate-600">
              Enter the 4-digit OTP sent to <strong>{phone}</strong>.
            </p>
            {devPreviewOtp && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Demo OTP Preview: <strong className="font-mono">{devPreviewOtp}</strong>
              </div>
            )}
            <input
              type="text"
              required
              maxLength={4}
              placeholder="4-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center font-mono text-sm tracking-widest"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0f172a] py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              {loading ? "Verifying..." : "Verify & Unlock PDF"}
            </button>
          </form>
        )}

        {step === "unlocked" && (
          <div className="py-5 text-center">
            <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-500" />
            <h4 className="mt-2.5 text-sm font-bold text-slate-900">Brochure Unlocked!</h4>
            <p className="mt-1 text-xs text-slate-600">
              Your request has been logged in PropMart CRM.
            </p>
            <a
              href={brochureUrl}
              download
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <FileDown className="h-4 w-4" />
              Download PDF Brochure Now
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
