"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NepalSkyline } from "./nepal-scene";

/**
 * Inner pages sit on one light sheet on the night-blue page, so dense content keeps dark text on a light surface.
 * The home page lays itself out on the dark page and places the skyline under its hero.
 */
export function PageSheet({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return <>{children}</>;
  return <div className="rounded-3xl bg-paper p-4 shadow-lift ring-1 ring-black/5 sm:p-8 print:p-0 print:shadow-none print:ring-0">{children}</div>;
}

/** The skyline above the footer, on every page except home (where it is under the hero). */
export function FooterSkyline() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <NepalSkyline className="mt-10" />;
}
