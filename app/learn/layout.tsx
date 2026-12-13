import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Know before you go",
  description: "Six one-minute lessons for Nepali workers before they go abroad: the fee limit, receipts, the contract, the passport, the agency licence and where to complain. With a short quiz.",
};

export default function LearnLayout({ children }: { children: ReactNode }) {
  return children;
}
