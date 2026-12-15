"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/format";

interface RentVsBuySimulatorProps {
  basePrice: number;
}

export function RentVsBuySimulator({ basePrice }: RentVsBuySimulatorProps) {
  const [monthlyRent, setMonthlyRent] = useState(
    Math.max(25000, Math.round((basePrice * 0.0032) / 1000) * 1000)
  );
  const [annualHikePct, setAnnualHikePct] = useState(7);

  const { chartData, breakEvenYear, netSavings15Y } = useMemo(() => {
    const appreciationRate = 0.085; // 8.5% Hyderabad corridor appreciation
    const rows: { year: string; buyEquity: number; cumulativeRent: number }[] = [];
    let cumRent = 0;
    let currentRent = monthlyRent;
    let propertyVal = basePrice;
    let loanBalance = basePrice * 0.8;
    const annualPrincipalPaydown = (basePrice * 0.8) / 20;
    let foundBreakEven: number | null = null;

    for (let yr = 1; yr <= 15; yr++) {
      cumRent += currentRent * 12;
      currentRent = currentRent * (1 + annualHikePct / 100);
      propertyVal = propertyVal * (1 + appreciationRate);
      loanBalance = Math.max(0, loanBalance - annualPrincipalPaydown);
      const netEquity = Math.round(propertyVal - loanBalance);

      if (!foundBreakEven && netEquity > cumRent) {
        foundBreakEven = yr;
      }

      rows.push({
        year: `Yr ${yr}`,
        buyEquity: Math.round(netEquity / 100000), // in Lakhs
        cumulativeRent: Math.round(cumRent / 100000), // in Lakhs
      });
    }

    const last = rows[rows.length - 1];
    return {
      chartData: rows,
      breakEvenYear: foundBreakEven ?? 5,
      netSavings15Y: Math.max(0, (last.buyEquity - last.cumulativeRent) * 100000),
    };
  }, [basePrice, monthlyRent, annualHikePct]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Rent vs. Buy Break-Even Simulator (15 Years)
          </h3>
          <p className="text-xs text-slate-500">
            Compares Home Equity vs. Cumulative Rent Paid (in ₹ Lakhs)
          </p>
        </div>
        <div className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 border border-emerald-200">
          Break-Even: Year {breakEvenYear} • 15Y Net Gain: {formatINR(netSavings15Y)}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Current Monthly Rent</span>
            <span className="text-slate-950">₹{monthlyRent.toLocaleString("en-IN")}/mo</span>
          </div>
          <input
            type="range"
            min={15000}
            max={200000}
            step={2500}
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#0f172a]"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Annual Rent Hike</span>
            <span className="text-slate-950">{annualHikePct}% / yr</span>
          </div>
          <input
            type="range"
            min={3}
            max={15}
            step={1}
            value={annualHikePct}
            onChange={(e) => setAnnualHikePct(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#0f172a]"
          />
        </div>
      </div>

      <div className="mt-4 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="year" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} unit="L" />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="buyEquity"
              name="Buy Net Equity (₹L)"
              stroke="#10b981"
              fill="#d1fae5"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="cumulativeRent"
              name="Cumulative Rent (₹L)"
              stroke="#ef4444"
              fill="#fee2e2"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
