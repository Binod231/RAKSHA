import { DEMO_CASES } from "../lib/demo";
import type { Extraction } from "../lib/types";

/** A fresh copy of the synthetic "bad" Malaysia contract's extracted facts (the model's output, not the rules'). */
export const base = (slug: "bad" | "risky" | "good" = "bad"): Extraction => structuredClone(DEMO_CASES.find((c) => c.slug === slug)!.terms);

export const fee = (category: string, amount: number | null, currency: string | null = "NPR", per = "once", months: number | null = null) =>
  ({ description: category, amount, currency, category, per, months }) as Extraction["worker_fees"][number];
