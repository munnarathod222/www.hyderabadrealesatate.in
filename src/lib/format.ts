import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr.toFixed(cr % 1 === 0 ? 0 : 2)} Cr`;
  }
  if (amount >= 100000) {
    const l = amount / 100000;
    return `₹${l.toFixed(l % 1 === 0 ? 0 : 1)}L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatNumberIN(num: number): string {
  return num.toLocaleString("en-IN");
}

export function calculateMonthlyEMI(
  principal: number,
  annualRatePct = 8.5,
  tenureYears = 20
): number {
  if (principal <= 0 || tenureYears <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  const n = tenureYears * 12;
  if (r === 0) return Math.round(principal / n);
  const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return Math.round(emi);
}

export function estimatePropertyEMI(basePrice: number): number {
  // Assume 20% down payment, 8.5% interest, 20 years tenure
  const loan = Math.round(basePrice * 0.8);
  return calculateMonthlyEMI(loan, 8.5, 20);
}

export function formatCountdown(expiresAt: string | Date | null): string | null {
  if (!expiresAt) return null;
  const target = new Date(expiresAt).getTime();
  const diff = target - Date.now();
  if (diff <= 0) return null;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m`;
}
