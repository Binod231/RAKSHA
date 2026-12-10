"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Inner pages sit straight on the cream page; their cards are ivory with a sand border, like paper on paper.
 * The home page lays itself out and places the story band under its hero.
 */
export function PageSheet({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return <>{children}</>;
  return <div className="pb-4">{children}</div>;
}
