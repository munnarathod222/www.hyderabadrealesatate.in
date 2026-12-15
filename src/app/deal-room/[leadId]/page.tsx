"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  FileDown,
  Lock,
  ShieldCheck,
  Unlock,
  Upload,
} from "lucide-react";
import { formatINR } from "@/lib/format";

interface RoomData {
  id: string;
  leadId: string;
  tokenAmount: number;
  tokenPaymentRef: string | null;
  panNumber: string | null;
  aadhaarLast4: string | null;
  coApplicantName: string | null;
  coApplicantPan: string | null;
  kycStatus: "locked" | "unlocked" | "submitted" | "verified";
}

export default function DealRoomPage() {
  const params = useParams<{ leadId: string }>();
  const leadId = params.leadId;

  const [room, setRoom] = useState<RoomData | null>(null);
  const [leadName, setLeadName] = useState("");
  const [propertyTitle, setPropertyTitle] = useState("");
  const [dealValue, setDealValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [panNumber, setPanNumber] = useState("");
  const [aadhaarLast4, setAadhaarLast4] = useState("");
  const [coApplicantName, setCoApplicantName] = useState("");
  const [coApplicantPan, setCoApplicantPan] = useState("");
  const [idProofUrl, setIdProofUrl] = useState("");
  const [panDocUrl, setPanDocUrl] = useState("");

  const loadRoom = async () => {
    setLoading(true);
    const res = await fetch(`/api/deal-room/${leadId}`);
    if (res.ok) {
      const data = await res.json();
      setRoom(data.room);
      setLeadName(data.lead?.name ?? "Buyer");
      setPropertyTitle(data.property?.title ?? "Hyderabad Property");
      setDealValue(data.property?.basePrice ?? data.lead?.dealValue ?? 0);
      if (data.room?.panNumber) setPanNumber(data.room.panNumber);
      if (data.room?.aadhaarLast4) setAadhaarLast4(data.room.aadhaarLast4);
      if (data.room?.coApplicantName) setCoApplicantName(data.room.coApplicantName);
      if (data.room?.coApplicantPan) setCoApplicantPan(data.room.coApplicantPan);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadRoom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  const handlePayToken = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/deal-room/${leadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pay_token" }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoom(data.room);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/deal-room/${leadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_kyc",
          panNumber,
          aadhaarLast4,
          coApplicantName,
          coApplicantPan,
          idProofUrl: idProofUrl || "/uploads/kyc-id-sample.pdf",
          panDocUrl: panDocUrl || "/uploads/kyc-pan-sample.pdf",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoom(data.room);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs font-semibold text-slate-600">
        Loading Encrypted KYC Deal Room...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Hyderabad RealEstate Encrypted KYC &amp; Token Escrow Vault
            </span>
            <h1 className="mt-1.5 text-xl font-extrabold text-slate-900">
              Deal Room: {leadName}
            </h1>
            <p className="text-xs text-slate-600">
              {propertyTitle} • Agreement Value: <strong>{formatINR(dealValue)}</strong>
            </p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            ← Storefront
          </Link>
        </div>

        {/* Step 1: Token Escrow */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {room?.kycStatus === "locked" ? (
                <Lock className="h-5 w-5 text-amber-600" />
              ) : (
                <Unlock className="h-5 w-5 text-emerald-600" />
              )}
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Step 1: Online Token Escrow ({formatINR(room?.tokenAmount ?? 100000)})
                </h2>
                <p className="text-xs text-slate-500">
                  {room?.tokenPaymentRef
                    ? `Paid & Verified • Escrow Ref: ${room.tokenPaymentRef}`
                    : "Pay refundable booking token to unlock your private R2 KYC Deal Room."}
                </p>
              </div>
            </div>

            {room?.kycStatus === "locked" ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handlePayToken}
                className="rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#0f172a] hover:bg-amber-400"
              >
                {submitting ? "Processing..." : "Pay ₹1,00,000 Token"}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Unlocked
              </span>
            )}
          </div>
        </div>

        {/* Step 2: Digital KYC & Documents */}
        {room && room.kycStatus !== "locked" && (
          <form
            onSubmit={handleSubmitKyc}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">
              Step 2: Digital KYC, Co-Applicant & Private R2 Upload
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Primary Applicant PAN *
                </label>
                <input
                  type="text"
                  required
                  value={panNumber}
                  onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Aadhaar Last 4 Digits *
                </label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={aadhaarLast4}
                  onChange={(e) => setAadhaarLast4(e.target.value)}
                  placeholder="4829"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Co-Applicant Name (Optional)
                </label>
                <input
                  type="text"
                  value={coApplicantName}
                  onChange={(e) => setCoApplicantName(e.target.value)}
                  placeholder="Spouse / Parent Name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Co-Applicant PAN (Optional)
                </label>
                <input
                  type="text"
                  value={coApplicantPan}
                  onChange={(e) => setCoApplicantPan(e.target.value.toUpperCase())}
                  placeholder="FGHIJ5678K"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs font-semibold text-slate-700">
                <Upload className="h-4 w-4 text-slate-500" />
                <span>{idProofUrl ? "ID Proof Attached ✓" : "Attach Aadhaar / Passport"}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setIdProofUrl(e.target.files[0].name);
                  }}
                />
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs font-semibold text-slate-700">
                <Upload className="h-4 w-4 text-slate-500" />
                <span>{panDocUrl ? "PAN Card Attached ✓" : "Attach PAN Card Scan"}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setPanDocUrl(e.target.files[0].name);
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0f172a] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              {submitting ? "Saving KYC..." : "Save KYC & Generate Draft Agreements"}
            </button>
          </form>
        )}

        {/* Step 3: Auto-Populated Draft Templates */}
        {room && room.kycStatus !== "locked" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Step 3: Auto-Populated E-Stamp & Draft Legal Templates
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pre-filled with applicant KYC, RERA ID, and Telangana jurisdiction details.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a
                href={`/api/deal-room/${leadId}/docs?type=booking`}
                download
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100"
              >
                <FileDown className="h-4 w-4 text-blue-600" />
                Download Draft Booking Form (PDF)
              </a>
              <a
                href={`/api/deal-room/${leadId}/docs?type=agreement`}
                download
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <FileDown className="h-4 w-4 text-emerald-600" />
                Download Agreement of Sale (PDF)
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
