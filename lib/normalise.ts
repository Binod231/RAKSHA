import { findDestinationName } from "./destinations";
import type { Facts } from "./types";

/** A sentence about probation, a trial period or notice, with no word showing it is about the contract's own length. */
const NOT_THE_CONTRACT_LENGTH = (sentence: string) =>
  /probation|trial period|notice/i.test(sentence) && !/contract|agreement|employment\s+(period|term|duration)|term of employment|\byears?\b/i.test(sentence);

const WORKER_FEE = new Set(["service_charge", "visa", "air_ticket", "medical", "training", "deposit"]);

/**
 * Fixes a known slip in the model's output with plain rules. A one-time payment the worker makes to the agency (a
 * service charge, visa, ticket, medical, training or deposit) is a worker fee, not a deduction from salary, even
 * when the model filed it under `deductions`. Left there it raised a false "recruitment costs are deducted from
 * your salary" flag. A monthly item, or a one-off with a non-fee category, is left alone.
 */
export function normaliseFacts<T extends Pick<Facts, "deductions" | "worker_fees" | "contract_months" | "clauses">>(input: T): T {
  let t = withDestinationName(input);
  const dur = t.clauses?.duration;
  // A contract length must be backed by the sentence it came from. No sentence, or one about probation or notice, means no length.
  const backed = typeof dur === "string" && dur.trim().length > 3 && dur.trim().toLowerCase() !== "null";
  if (t.contract_months != null && (!backed || NOT_THE_CONTRACT_LENGTH(dur as string))) t = { ...t, contract_months: null };
  const moved = t.deductions.filter((d) => d.per === "once" && WORKER_FEE.has(d.category));
  if (!moved.length) return t;
  const key = (x: { category: string; amount: number | null; currency: string | null }) => `${x.category}|${x.amount}|${(x.currency ?? "").toUpperCase()}`;
  const have = new Set(t.worker_fees.map(key));
  return {
    ...t,
    deductions: t.deductions.filter((d) => !moved.includes(d)),
    worker_fees: [...t.worker_fees, ...moved.filter((m) => !have.has(key(m)))],
  };
}

type Loose = { destination_country?: string; destination_name?: string | null; job_title?: string | null; clauses?: Record<string, string | null>; summary?: { en?: string }; key_terms?: { label?: { en?: string }; value?: { en?: string } }[] };
/**
 * A destination outside the seven listed countries must carry its name. The model is asked for it, but when it leaves
 * it empty the name is read from the terms it did extract: first a key term labelled destination or country, then the
 * job title, clauses and summary, and only when exactly one listed country appears there.
 */
function withDestinationName<T>(input: T): T {
  const x = input as unknown as Loose;
  if (x.destination_country !== "Other" || x.destination_name) return input;
  const fromTerm = (x.key_terms ?? []).filter((k) => /destination|country|location|place of work/i.test(k.label?.en ?? "")).map((k) => k.value?.en ?? "").join(" ");
  const name = findDestinationName(fromTerm) ?? findDestinationName([x.job_title, ...Object.values(x.clauses ?? {}), x.summary?.en].filter(Boolean).join(" \n "));
  return name ? ({ ...input, destination_name: name } as T) : input;
}
