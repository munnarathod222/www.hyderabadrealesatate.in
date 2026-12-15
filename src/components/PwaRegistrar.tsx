"use client";

import React, { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaRegistrar() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error iOS Safari standalone property
      Boolean(window.navigator.standalone);

    if (isStandalone || sessionStorage.getItem("pwa_banner_dismissed") === "1") {
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|android/.test(ua);
    if (isIos && isSafari) {
      setShowIosTip(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    sessionStorage.setItem("pwa_banner_dismissed", "1");
  };

  if (dismissed || (!deferredPrompt && !showIosTip)) return null;

  return (
    <div className="fixed bottom-16 left-3 right-3 z-50 mx-auto max-w-md rounded-2xl border border-slate-700 bg-[#0f172a] p-3 text-white shadow-2xl md:bottom-4 md:left-auto md:right-4">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icons/icon-192.png"
            alt="Hyderabad RealEstate"
            className="h-9 w-9 shrink-0 rounded-lg bg-white p-0.5 object-contain"
          />
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold">Install Hyderabad RealEstate</div>
            {deferredPrompt ? (
              <div className="truncate text-[11px] text-slate-300">
                Add app to your home screen for instant access
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] text-slate-300">
                <span>Tap</span>
                <Share className="inline h-3 w-3 text-amber-400" />
                <span>then &ldquo;Add to Home Screen&rdquo;</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={async () => {
                await deferredPrompt.prompt();
                const choice = await deferredPrompt.userChoice;
                if (choice.outcome === "accepted") {
                  setDeferredPrompt(null);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#f59e0b] px-2.5 py-1.5 text-xs font-bold text-[#0f172a] hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Dismiss install prompt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
