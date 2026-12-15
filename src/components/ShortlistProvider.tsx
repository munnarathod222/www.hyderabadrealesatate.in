"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface ShortlistContextValue {
  wishlistIds: string[];
  compareIds: string[];
  toggleWishlist: (id: string) => void;
  toggleCompare: (id: string) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

const ShortlistContext = createContext<ShortlistContextValue | null>(null);

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const savedWish = localStorage.getItem("propmart_wishlist");
      const savedCompare = localStorage.getItem("propmart_compare");
      if (savedWish) setWishlistIds(JSON.parse(savedWish));
      if (savedCompare) setCompareIds(JSON.parse(savedCompare));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("propmart_wishlist", JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem("propmart_compare", JSON.stringify(compareIds));
    } catch {
      // ignore
    }
  }, [compareIds]);

  const toggleWishlist = (id: string) => {
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const removeCompare = (id: string) => {
    setCompareIds((prev) => prev.filter((item) => item !== id));
  };

  const clearCompare = () => setCompareIds([]);

  return (
    <ShortlistContext.Provider
      value={{
        wishlistIds,
        compareIds,
        toggleWishlist,
        toggleCompare,
        removeCompare,
        clearCompare,
      }}
    >
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) {
    throw new Error("useShortlist must be used inside ShortlistProvider");
  }
  return ctx;
}
