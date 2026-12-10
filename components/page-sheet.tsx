"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Inner pages sit on one light sheet above the illustrated background, so every page keeps dark text on a light
 * surface. The home page draws its own sheet below the hero, because the hero sits directly on the sky.
 */
export function PageSheet({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return <>{children}</>;
  return <div className="rounded-3xl bg-paper p-4 shadow-lift ring-1 ring-black/5 sm:p-8 print:p-0 print:shadow-none print:ring-0">{children}</div>;
}
