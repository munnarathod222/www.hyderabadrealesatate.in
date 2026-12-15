import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ShortlistProvider } from "@/components/ShortlistProvider";
import { PwaRegistrar } from "@/components/PwaRegistrar";

export const metadata: Metadata = {
  title: "Hyderabad RealEstate — Verified Homes, Villas, Plots & CRM",
  description:
    "Browse RERA-verified apartments, villas, open plots, and commercial warehouses in Hyderabad with live unit inventory, instant EMI calculation, and slot-based site visits.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Hyderabad RealEstate",
  },
};

export const viewport: Viewport = {
  themeColor: "#131921",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ShortlistProvider>
          {children}
          <PwaRegistrar />
        </ShortlistProvider>
      </body>
    </html>
  );
}
