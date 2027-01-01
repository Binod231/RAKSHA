import type { Facts } from "./types";

// Pure functions with no server-only imports, so they can be unit tested (tests/merge.test.ts).

/** Pulls the first JSON object out of free text, tolerating code fences and trailing commas. */
export function parseJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The model returned no JSON");
  const body = text.slice(start, end + 1).replace(/,\s*([}\]])/g, "$1");
  const parsed = JSON.parse(body);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("The model returned no JSON object");
  return parsed;
}


// Merging readings. For terms that hurt the worker, any reader saying so is enough (a missed passport clause is the
// worst error). Money items need a majority when there are three readers, so one invented fee cannot cause a false
// alarm. Every difference is recorded and shown to the user.
const RANK = {
  tri: { no: 0, unclear: 1, yes: 2 },
  paid: { yes: 0, unclear: 1, no: 2 },
  housing: { provided: 0, unclear: 1, not_provided: 2 },
  ticket: { employer: 0, unclear: 1, worker: 2 },
} as const;
export const worst = <K extends string>(vals: K[], rank: Record<string, number>): K => vals.reduce((a, b) => (rank[b] > rank[a] ? b : a));
export const itemKey = (x: { category: string; amount: number | null; currency: string | null }) => `${x.category}|${x.amount}|${(x.currency ?? "").toUpperCase()}`;

export const DISAGREEMENT_FIELDS = ["passport", "deductions", "fees", "return_ticket", "termination", "penalty", "housing", "overtime", "wage", "hours", "days", "duration"] as const;

/** Passport retained by the company, found by plain text matching on the English translation. */
export function passportHeldInText(english: string): boolean {
  return english.split(/\n+/).some((line) => {
    if (!/passport/i.test(line)) return false;
    const company = /\b(company|employer|agency|sponsor|kafeel|management)\b/i.test(line);
    const holds = /\b(hold|holds|held|keep|keeps|kept|retain|retains|retained|retention|safekeep\w*|custody|confiscat\w*)\b/i.test(line);
    const negated = /\b(not|never|no)\s+(be\s+)?(hold|keep|retain|allowed)/i.test(line);
    const ownPassport = /\b(employee|worker)\b[^.]{0,30}\b(keeps?|holds?|retains?)\b[^.]{0,20}\b(his|her|their|own)\b/i.test(line);
    return company && holds && !negated && !ownPassport;
  });
}

export function mergeReadings(all: Facts[], englishTexts: string[] = []): { merged: Facts; disagreements: string[] } {
  const a = all[0];
  const d: string[] = [];
  const m: Facts = { ...a };
  const differs = <T,>(f: (x: Facts) => T) => new Set(all.map((x) => JSON.stringify(f(x)))).size > 1;
  const tri = (k: "passport_held_by_employer" | "employer_can_terminate_without_notice" | "worker_penalty_for_quitting", label: string) => {
    if (differs((x) => x[k])) d.push(label);
    m[k] = worst(all.map((x) => x[k]), RANK.tri);
  };
  tri("passport_held_by_employer", "passport");
  tri("employer_can_terminate_without_notice", "termination");
  tri("worker_penalty_for_quitting", "penalty");
  if (m.passport_held_by_employer !== "yes" && englishTexts.some(passportHeldInText)) {
    m.passport_held_by_employer = "yes";
    if (!d.includes("passport")) d.push("passport");
  }
  if (differs((x) => x.overtime_paid)) d.push("overtime");
  m.overtime_paid = worst(all.map((x) => x.overtime_paid), RANK.paid);
  if (differs((x) => x.housing)) d.push("housing");
  m.housing = worst(all.map((x) => x.housing), RANK.housing);
  if (differs((x) => x.return_ticket_paid_by)) d.push("return_ticket");
  m.return_ticket_paid_by = worst(all.map((x) => x.return_ticket_paid_by), RANK.ticket);

  const items = <T extends { category: string; amount: number | null; currency: string | null }>(pick: (x: Facts) => T[], label: string): T[] => {
    const lists = all.map(pick);
    if (differs((x) => pick(x).map(itemKey).sort())) d.push(label);
    const count = new Map<string, { n: number; item: T }>();
    for (const l of lists) for (const k of new Set(l.map(itemKey))) count.set(k, { n: (count.get(k)?.n ?? 0) + 1, item: l.find((i) => itemKey(i) === k)! });
    // three or more readers: keep an item that at least two saw. Fewer: keep everything.
    const need = all.length >= 3 ? 2 : 1;
    return [...count.values()].filter((c) => c.n >= need).map((c) => c.item);
  };
  m.deductions = items((x) => x.deductions, "deductions");
  m.worker_fees = items((x) => x.worker_fees, "fees");

  const amounts = all.map((x) => x.monthly_wage).filter((w) => w.amount != null);
  if (differs((x) => x.monthly_wage.amount)) {
    d.push("wage");
    // the most common reading; ties go to the lower wage (worse for the worker)
    const tally = new Map<number, number>();
    for (const w of amounts) tally.set(w.amount!, (tally.get(w.amount!) ?? 0) + 1);
    const best = [...tally.entries()].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0];
    if (best) m.monthly_wage = amounts.find((w) => w.amount === best[0])!;
  }
  const num = (k: "hours_per_day" | "days_per_week", label: string) => {
    if (differs((x) => x[k])) d.push(label);
    const vals = all.map((x) => x[k]).filter((v): v is number => v != null);
    m[k] = vals.length ? Math.max(...vals) : null;
  };
  num("hours_per_day", "hours");
  num("days_per_week", "days");
  if (differs((x) => x.contract_months)) d.push("duration");
  // A permit or visa is not a contract: if at least half of the readers say so, treat it as one.
  const permits = all.filter((x) => x.document_kind === "labour_permit_or_visa").length;
  // Decided by vote, not inherited from the first reader: a permit only if at least half of the readers say so.
  m.document_kind = permits * 2 >= all.length ? "labour_permit_or_visa" : (all.map((x) => x.document_kind).find((k) => k !== "labour_permit_or_visa") ?? "contract");
  const first = <T,>(f: (x: Facts) => T | null) => all.map(f).find((v) => v != null) ?? null;
  m.contract_months = first((x) => x.contract_months);
  m.agency_name = first((x) => x.agency_name);
  m.agency_licence_no = first((x) => x.agency_licence_no);
  m.employer_name = first((x) => x.employer_name);
  m.job_title = first((x) => x.job_title);
  const country = all.map((x) => x.destination_country).find((c) => c !== "Unknown" && c !== "Other");
  if (country) m.destination_country = country;
  m.destination_name = country ? null : first((x) => x.destination_name);
  return { merged: m, disagreements: d };
}

