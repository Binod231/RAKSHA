import { z } from "zod";
import { COUNTRIES } from "./countries";

/**
 * Tolerant parsing of what the model returns. The strict schema in types.ts is what the model is TOLD to produce;
 * real contracts make it drift (a country that is not on our list, "1,200 MYR" instead of 1200, a missing key).
 * Rejecting the whole answer for that made the app say "could not read this document" for readable contracts.
 *
 * Rule: repair what is unambiguous, and when a value cannot be understood fall back to the cautious one. For a
 * yes/no/unclear field that is "unclear", never "no", so a repaired field can raise a warning but never hide one.
 */

/** "1,200", "MYR 1200", "8 hours", 8 -> number. Anything else -> null. */
export function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const m = v.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

const toText = (v: unknown): string | null => {
  if (v == null) return null;
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return null;
};

const num = z.preprocess(toNumber, z.number().nullable()).catch(null);
const text = z.preprocess(toText, z.string().nullable()).catch(null);
const str = (fallback: string) => z.preprocess((v) => toText(v) ?? fallback, z.string()).catch(fallback);

const norm = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase().replace(/[\s-]+/g, "_") : v);

/** An enum that accepts different case or spacing and maps anything else to a chosen fallback. */
function oneOf<T extends [string, ...string[]]>(values: T, fallback: T[number], aliases: Record<string, T[number]> = {}) {
  return z
    .preprocess((v) => {
      if (v === true) return aliases["true"];
      if (v === false) return aliases["false"];
      const n = norm(v);
      return typeof n === "string" && n in aliases ? aliases[n] : n;
    }, z.enum(values))
    .catch(fallback);
}

const triAliases = { true: "yes", false: "no", y: "yes", n: "no", not_stated: "unclear", unknown: "unclear", not_mentioned: "unclear", n_a: "unclear", none: "no" } as const;
const tri = oneOf(["yes", "no", "unclear"], "unclear", triAliases);

const pickCountry = (v: unknown) => {
  const t = typeof v === "string" ? v.trim() : "";
  if (!t) return "Unknown";
  if ((COUNTRIES as readonly string[]).includes(t)) return t;
  if (/malaysia/i.test(t)) return "Malaysia";
  if (/qatar|doha/i.test(t)) return "Qatar";
  if (/saudi|ksa\b|riyadh|jeddah|dammam/i.test(t)) return "Saudi Arabia";
  if (/\buae\b|emirates|dubai|abu\s*dhabi|sharjah|ajman/i.test(t)) return "UAE";
  if (/kuwait/i.test(t)) return "Kuwait";
  if (/bahrain/i.test(t)) return "Bahrain";
  if (/\boman\b|muscat/i.test(t)) return "Oman";
  if (/unknown|not stated|n\/a/i.test(t)) return "Unknown";
  return "Other";
};

/** A country name from the model: letters, spaces and a few marks only, at most 40 characters. */
const cleanCountryName = (v: string | null) => {
  const s = (v ?? "").replace(/[^\p{L}\p{M} .,'()-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
  return s && !/^(other|unknown|n\/a|not stated|null)$/i.test(s) ? s : null;
};
/**
 * The model may write a country we have no rule list for ("Japan") straight into destination_country. That slot only
 * holds the listed countries, so the name is copied to destination_name before the answer is read, and is not lost.
 */
export function keepCountryName(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  const o = input as Record<string, unknown>;
  const raw = typeof o.destination_country === "string" ? o.destination_country : "";
  if (pickCountry(raw) !== "Other" || (COUNTRIES as readonly string[]).includes(raw.trim()) || cleanCountryName(toText(o.destination_name))) return input;
  return { ...o, destination_name: raw };
}
const Money = z
  .object({
    description: str(""),
    amount: num,
    currency: text,
    category: oneOf(["service_charge", "visa", "air_ticket", "medical", "training", "insurance_or_welfare", "deposit", "other"], "other", {
      recruitment_fee: "service_charge",
      recruitment: "service_charge",
      agency_fee: "service_charge",
      service_fee: "service_charge",
      service_charge_fee: "service_charge",
      visa_fee: "visa",
      visa_processing: "visa",
      work_visa: "visa",
      air_fare: "air_ticket",
      airfare: "air_ticket",
      air_ticket_fee: "air_ticket",
      medical_test: "medical",
      medical_fee: "medical",
      medical_examination: "medical",
      training_fee: "training",
      orientation: "training",
      security_deposit: "deposit",
      ticket: "air_ticket",
      flight: "air_ticket",
      insurance: "insurance_or_welfare",
      welfare: "insurance_or_welfare",
    }),
    per: oneOf(["month", "once", "unclear"], "unclear", { monthly: "month", per_month: "month", one_time: "once", single: "once", lump_sum: "once" }),
    months: num,
  })
  .catch({ description: "", amount: null, currency: null, category: "other", per: "unclear", months: null });

const list = <T extends z.ZodType>(item: T) =>
  z.preprocess((v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []), z.array(item)).catch([]);

const bi = z
  .preprocess(
    (v) => (typeof v === "string" ? { ne: v, en: v } : v),
    z.object({ ne: str(""), en: str("") }),
  )
  .catch({ ne: "", en: "" });

const clauses = z
  .object({ wage: text, hours: text, housing: text, fees_paid_by_worker: text, deductions: text, passport: text, return_ticket: text, termination: text, duration: text })
  .catch({ wage: null, hours: null, housing: null, fees_paid_by_worker: null, deductions: null, passport: null, return_ticket: null, termination: null, duration: null });

const provided = oneOf(["provided", "not_provided", "unclear"], "unclear", { yes: "provided", no: "not_provided", true: "provided", false: "not_provided", not_stated: "unclear" });

/** Tolerant version of ExtractionSchema. Never throws on an object. summary and key_terms may come back empty. */
export const LenientExtraction = z.object({
  document_kind: oneOf(["contract", "labour_permit_or_visa", "other"], "contract", { permit: "labour_permit_or_visa", visa: "labour_permit_or_visa", work_permit: "labour_permit_or_visa", labor_permit: "labour_permit_or_visa" }),
  is_employment_document: z.preprocess((v) => (typeof v === "string" ? !/^(false|no)$/i.test(v.trim()) : v), z.boolean()).catch(true),
  document_language: str("unknown"),
  clauses,
  destination_country: z.preprocess(pickCountry, z.enum(COUNTRIES)).catch("Unknown"),
  destination_name: z.preprocess((v) => cleanCountryName(toText(v)), z.string().nullable()).catch(null),
  employer_name: text,
  agency_name: text,
  agency_licence_no: text,
  job_title: text,
  monthly_wage: z.object({ amount: num, currency: text }).catch({ amount: null, currency: null }),
  hours_per_day: num,
  days_per_week: num,
  overtime_paid: oneOf(["yes", "no", "unclear"], "unclear", triAliases),
  housing: provided,
  food: provided,
  contract_months: num,
  deductions: list(Money),
  worker_fees: list(Money),
  passport_held_by_employer: tri,
  return_ticket_paid_by: oneOf(["employer", "worker", "unclear"], "unclear", { company: "employer", employee: "worker", not_stated: "unclear", unknown: "unclear" }),
  employer_can_terminate_without_notice: tri,
  worker_penalty_for_quitting: tri,
  summary: bi,
  key_terms: list(z.object({ label: bi, value: bi, quote: text.optional() })),
});

/** Issues the STRICT schema would have raised: path and code only, never the values (they can hold personal data). */
export function describeIssues(issues: { path: PropertyKey[]; code: string }[]): string {
  return issues
    .slice(0, 12)
    .map((i) => `${i.path.map(String).join(".") || "(root)"}:${i.code}`)
    .join(", ");
}
