"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PlaneIcon } from "./plane-loader";

/**
 * Shows a plane flying across the top of the screen from the moment an internal link is clicked until the new page
 * has arrived, so a slow page change never looks like nothing happened.
 */
const MIN_SHOWN_MS = 1100;

export function RouteProgress() {
  const pathname = usePathname();
  // The page the click started from. Loading lasts while the current path is still that page.
  const [from, setFrom] = useState<string | null>(null);
  const started = useRef(0);
  const active = from !== null;

  // Pages that are already prefetched open almost at once. Keep the plane up for a moment so the change is still visible.
  useEffect(() => {
    if (from === null || from === pathname) return;
    const t = setTimeout(() => setFrom(null), Math.max(0, MIN_SHOWN_MS - (Date.now() - started.current)));
    return () => clearTimeout(t);
  }, [pathname, from]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return;
      started.current = Date.now();
      setFrom(location.pathname);
      clearTimeout(timer);
      timer = setTimeout(() => setFrom(null), 15000);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      clearTimeout(timer);
    };
  }, []);

  if (!active) return null;
  return (
    <div role="status" aria-label="Loading" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-9 print:hidden">
      <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-blue-900/10">
        <div className="route-bar h-full bg-gradient-to-r from-blue-900 via-accent to-blue-900" />
      </div>
      <span className="route-plane absolute top-1.5">
        <PlaneIcon className="h-6 w-12 drop-shadow-sm" />
      </span>
    </div>
  );
}
