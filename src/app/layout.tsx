import type { Metadata } from "next";
import "./globals.css";
import { ShortlistProvider } from "@/components/ShortlistProvider";

export const metadata: Metadata = {
  title: "Hyderabad RealEstate — Verified Homes, Villas, Plots & CRM",
  description:
    "Browse RERA-verified apartments, villas, open plots, and commercial warehouses in Hyderabad with live unit inventory, instant EMI calculation, and slot-based site visits.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ShortlistProvider>{children}</ShortlistProvider>
      </body>
    </html>
  );
}
