"use client";
import type { ReactNode } from "react";

/** Pages sit directly on the cream paper; their cards are ivory with a sand border. The hero art and footer art are never covered. */
export function PageSheet({ children }: { children: ReactNode }) {
  return <div className="pb-4">{children}</div>;
}
