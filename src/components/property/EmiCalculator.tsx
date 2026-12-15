"use client";

import React, { useState } from "react";
import { calculateMonthlyEMI, formatINR, formatNumberIN } from "@/lib/format";

interface EmiCalculatorProps {
  basePrice: number;
}

export function EmiCalculator({ basePrice }: EmiCalculatorProps) {
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  const downPaymentAmount = Math.round((basePrice * downPaymentPct) / 100);
  const loanAmount = Math.max(0, basePrice - downPaymentAmount);
  const monthlyEmi = calculateMonthlyEMI(loanAmount, interestRate, tenureYears);
  const totalPayable = monthlyEmi * tenureYears * 12;
  const totalInterest = Math.max(0, totalPayable - loanAmount);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h3 className="text-base font-bold text-slate-900">EMI Calculator</h3>
        <span className="text-xs font-medium text-slate-500">
          Home Loan Estimate @ {interestRate}% p.a.
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Loan Amount</span>
            <span className="text-slate-950">{formatINR(loanAmount)}</span>
          </div>
          <input
            type="range"
            min={10}
            max={90}
            step={5}
            value={100 - downPaymentPct}
            onChange={(e) => setDownPaymentPct(100 - Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#2563eb]"
          />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>10% LTV</span>
            <span>90% LTV</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Down Payment ({downPaymentPct}%)</span>
            <span className="text-slate-950">{formatINR(downPaymentAmount)}</span>
          </div>
          <input
            type="range"
            min={10}
            max={90}
            step={5}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#2563eb]"
          />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>10%</span>
            <span>90%</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Interest Rate</span>
            <span className="text-slate-950">{interestRate.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min={7}
            max={12}
            step={0.1}
            value={interestRate}
            onChange={(e) => setInterestRate(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#2563eb]"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>Tenure</span>
            <span className="text-slate-950">{tenureYears} Years</span>
          </div>
          <input
            type="range"
            min={5}
            max={30}
            step={1}
            value={tenureYears}
            onChange={(e) => setTenureYears(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#2563eb]"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-200">
        <div>
          <div className="text-xs text-slate-500">Monthly EMI</div>
          <div className="text-lg font-extrabold text-slate-950">
            ₹{formatNumberIN(monthlyEmi)}/mo
          </div>
        </div>
        <div className="text-right text-xs text-slate-600">
          <div>Principal: {formatINR(loanAmount)}</div>
          <div>Est. Interest: {formatINR(totalInterest)}</div>
        </div>
      </div>
    </div>
  );
}
