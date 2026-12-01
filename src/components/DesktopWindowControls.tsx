"use client";

import { useEffect, useState } from "react";

type NilDesktopApi = {
  isDesktop: true;
  platform: string;
  windowControl: (action: "minimize" | "maximize" | "close") => void;
};

declare global {
  interface Window {
    nilDesktop?: NilDesktopApi;
  }
}

/**
 * Minimize / maximize / close buttons for the desktop app.
 * Renders nothing on the website (only exists when running inside the NIL desktop window).
 */
export function DesktopWindowControls() {
  const [api, setApi] = useState<NilDesktopApi | null>(null);

  useEffect(() => {
    if (window.nilDesktop?.isDesktop) setApi(window.nilDesktop);
  }, []);

  // macOS uses its own window buttons, so only Windows draws these.
  if (!api || api.platform !== "win32") return null;

  const btn =
    "flex h-10 w-12 items-center justify-center text-muted transition hover:bg-mint/10 hover:text-foam";

  return (
    <div className="absolute right-0 top-0 flex h-10">
      <button
        type="button"
        aria-label="Minimize"
        title="Minimize"
        className={btn}
        onClick={() => api.windowControl("minimize")}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M0 5h10" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Maximize"
        title="Maximize"
        className={btn}
        onClick={() => api.windowControl("maximize")}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Close"
        title="Close"
        className="flex h-10 w-12 items-center justify-center text-muted transition hover:bg-[#e81123] hover:text-white"
        onClick={() => api.windowControl("close")}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M0 0L10 10M10 0L0 10" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>
    </div>
  );
}
