"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Bath,
  Car,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  ShieldCheck,
  Star,
  TrendingDown,
  Zap,
} from "lucide-react";
import {
  estimatePropertyEMI,
  formatCountdown,
  formatINR,
  formatNumberIN,
} from "@/lib/format";
import { useShortlist } from "@/components/ShortlistProvider";
import type { PropertyItem } from "@/types/propmart";

interface PropertyCardProps {
  property: PropertyItem;
  viewMode: "grid" | "list";
  onBookSiteVisit: (property: PropertyItem) => void;
}

export function PropertyCard({ property, viewMode, onBookSiteVisit }: PropertyCardProps) {
  const { wishlistIds, compareIds, toggleWishlist, toggleCompare } = useShortlist();
  const images = property.media.filter((m) => m.mediaType === "image");
  const [imgIdx, setImgIdx] = useState(0);

  const isWishlisted = wishlistIds.includes(property.id);
  const isCompared = compareIds.includes(property.id);
  const countdown = formatCountdown(property.flashDealExpiresAt);
  const emi = estimatePropertyEMI(property.basePrice);

  const stockBadge =
    property.availableUnitsCount === 0
      ? { text: "Sold Out", cls: "bg-red-600 text-white" }
      : property.availableUnitsCount <= 3
      ? {
          text: `Only ${property.availableUnitsCount} Unit${property.availableUnitsCount > 1 ? "s" : ""} Left!`,
          cls: "bg-amber-100 text-amber-900 border border-amber-300",
        }
      : {
          text:
            property.possessionStatus === "ready_to_move"
              ? "Ready to Move"
              : property.possessionStatus === "new_launch"
              ? "New Launch"
              : "Under Construction",
          cls: "bg-white/95 text-slate-900 border border-slate-200",
        };

  const currentImage = images[imgIdx]?.url || null;

  return (
    <article
      className={`group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md ${
        viewMode === "list" ? "flex flex-col sm:flex-row" : "flex flex-col"
      }`}
    >
      {/* Image Carousel */}
      <div
        className={`relative overflow-hidden bg-slate-100 ${
          viewMode === "list" ? "h-56 w-full sm:h-auto sm:w-80 shrink-0" : "h-52 w-full"
        }`}
      >
        <Link href={`/properties/${property.slug}`}>
          {currentImage ? (
            <img
              src={currentImage}
              alt={property.title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-200 text-xs font-semibold text-slate-500">
              No Image Uploaded
            </div>
          )}
        </Link>

        {/* Top-left Stock / Possession Badge */}
        <span
          className={`absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[11px] font-bold shadow-sm ${stockBadge.cls}`}
        >
          {stockBadge.text}
        </span>

        {/* Top-right Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(property.id)}
          aria-label="Shortlist property"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm hover:bg-white"
        >
          <Heart
            className={`h-4 w-4 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`}
          />
        </button>

        {/* Carousel Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setImgIdx((prev) => (prev - 1 + images.length) % images.length)}
              className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/65"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setImgIdx((prev) => (prev + 1) % images.length)}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/65"
              aria-label="Next image"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span
              className={`absolute right-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm ${
                property.flashDealTitle ? "bottom-8" : "bottom-2.5"
              }`}
            >
              {imgIdx + 1}/{images.length}
            </span>
          </>
        )}

        {/* Bottom Flash Offer Banner */}
        {property.flashDealTitle && (
          <div className="absolute bottom-0 left-0 right-0 flex items-center gap-1.5 bg-amber-50/95 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950 backdrop-blur-sm">
            <Zap className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span className="truncate">
              {property.flashDealTitle}
              {countdown ? ` • ${countdown} left` : ""}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          {/* Urgency / Deal Pill */}
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {property.priceDropAmount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                <TrendingDown className="h-3 w-3" />
                Price Dropped by {formatINR(property.priceDropAmount)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 border border-rose-200">
                <Flame className="h-3 w-3" />
                Hot Property: {property.viewsToday} viewed today
              </span>
            )}
          </div>

          <Link href={`/properties/${property.slug}`} className="hover:text-amber-700">
            <h3 className="text-base font-bold text-slate-900 line-clamp-1">
              {property.title}
            </h3>
          </Link>

          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
            {property.bhkConfig} • {formatNumberIN(property.superBuiltupSqft)} sq.ft •{" "}
            {property.facing} Facing
          </p>

          {/* Pricing + EMI */}
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-extrabold text-slate-950">
              {formatINR(property.basePrice)}
            </span>
            <span className="text-xs text-slate-500">
              ₹{formatNumberIN(property.pricePerSqft)}/sq.ft
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              EMI starts at {formatINR(emi)}/mo
            </span>
          </div>

          {/* Specs & Rating */}
          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-600">
            <div className="flex items-center gap-3">
              {property.bedrooms > 0 && (
                <span className="inline-flex items-center gap-1">
                  <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                  {property.bedrooms} Bed
                </span>
              )}
              {property.bathrooms > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Bath className="h-3.5 w-3.5 text-slate-400" />
                  {property.bathrooms} Bath
                </span>
              )}
              {property.parkingSlots > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Car className="h-3.5 w-3.5 text-slate-400" />
                  {property.parkingSlots} Parking
                </span>
              )}
            </div>
            {property.reviewCount > 0 && (
              <div className="flex items-center gap-1 font-semibold text-slate-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>{property.rating}</span>
                <span className="font-normal text-slate-400">({property.reviewCount})</span>
              </div>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>RERA ID: {property.reraId}</span>
          </div>

          {property.commuteHubs && property.commuteHubs.length > 0 && (
            <div className="mt-1.5 rounded-md bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 truncate border border-slate-100">
              🚗 {property.commuteHubs[0].mins} mins to {property.commuteHubs[0].hub}
              {property.commuteHubs[1]
                ? ` • ${property.commuteHubs[1].mins} mins to ${property.commuteHubs[1].hub}`
                : ""}
            </div>
          )}
        </div>

        {/* Bottom CTA Row */}
        <div className="mt-3.5 flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              isCompared
                ? "border-[#0f172a] bg-[#0f172a] text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <input
              type="checkbox"
              checked={isCompared}
              readOnly
              className="pointer-events-none h-3.5 w-3.5 accent-amber-500"
            />
            <span>Compare</span>
          </button>

          <button
            type="button"
            onClick={() => onBookSiteVisit(property)}
            className="flex-1 whitespace-nowrap rounded-lg bg-[#f59e0b] px-2.5 py-1.5 text-xs font-bold text-[#0f172a] shadow-sm transition hover:bg-amber-400 sm:px-3"
          >
            Book Site Visit
          </button>

          <Link
            href={`/properties/${property.slug}`}
            className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 sm:px-3"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
