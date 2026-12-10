import { z } from "zod";

/** A string in both languages. Nepali is primary, English is the fallback. */
export type Bi = { ne: string; en: string };
export const BiSchema = z.object({ ne: z.string(), en: z.string() });

export const COUNTRIES = [
  "Malaysia",
  "Qatar",
  "Saudi Arabia",
  "UAE",
  "Kuwait",
  "Bahrain",
  "Oman",
  "Other",
  "Unknown",
] as const;
/** The seven destinations covered by Nepal's free-visa free-ticket policy (July 2015). */
export const FREE_VISA_COUNTRIES = COUNTRIES.slice(0, 7);

const Tri = z.enum(["yes", "no", "unclear"]);
const FeeCategory = z.enum([
  "service_charge",
  "visa",
  "air_ticket",
  "medical",
  "training",
  "insurance_or_welfare",
  "deposit",
  "other",
]);
const Money = z.object({
  description: z.string(),
  amount: z.number().nullable(),
  currency: z.string().nullable(),
  category: FeeCategory,
  per: z.enum(["month", "once", "unclear"]),
  months: z.number().nullable(),
});

/** What the model must return. Facts only: the code, not the model, decides what is a red flag. */
export const ExtractionSchema = z.object({
  /** What kind of paper this is. A permit or visa is not a contract and is not analysed as one. */
  document_kind: z.enum(["contract", "labour_permit_or_visa", "other"]),
  is_employment_document: z.boolean(),
  document_language: z.string(),
  /** Exact sentences copied from the document, in its own language, BEFORE the decisions below. null if absent. */
  clauses: z.object({
    wage: z.string().nullable(),
    hours: z.string().nullable(),
    housing: z.string().nullable(),
    fees_paid_by_worker: z.string().nullable(),
    deductions: z.string().nullable(),
    passport: z.string().nullable(),
    return_ticket: z.string().nullable(),
    termination: z.string().nullable(),
    duration: z.string().nullable(),
  }),
  destination_country: z.enum(COUNTRIES),
  employer_name: z.string().nullable(),
  agency_name: z.string().nullable(),
  agency_licence_no: z.string().nullable(),
  job_title: z.string().nullable(),
  monthly_wage: z.object({ amount: z.number().nullable(), currency: z.string().nullable() }),
  hours_per_day: z.number().nullable(),
  days_per_week: z.number().nullable(),
  overtime_paid: Tri,
  housing: z.enum(["provided", "not_provided", "unclear"]),
  food: z.enum(["provided", "not_provided", "unclear"]),
  contract_months: z.number().nullable(),
  deductions: z.array(Money),
  worker_fees: z.array(Money),
  passport_held_by_employer: Tri,
  return_ticket_paid_by: z.enum(["employer", "worker", "unclear"]),
  employer_can_terminate_without_notice: Tri,
  worker_penalty_for_quitting: Tri,
  summary: BiSchema,
  key_terms: z.array(
    z.object({ label: BiSchema, value: BiSchema, quote: z.string().nullable().optional() }),
  ),
});
/** Present when the document was read through machine translation instead of directly. */
export type Reading = {
  route: "translated";
  from: string;
  /** the English text the facts were extracted from, so a trusted reader can check it */
  english: string;
  readers: string[];
  /** fields on which the two readers disagreed (the riskier reading was kept) */
  disagreements: string[];
};
export type FeeCategory = "service_charge" | "visa" | "air_ticket" | "medical" | "training" | "insurance_or_welfare" | "deposit" | "other";
export type MoneyItem = {
  description: string;
  amount: number | null;
  currency: string | null;
  category: FeeCategory;
  per: "month" | "once" | "unclear";
  months: number | null;
};
export type KeyTerm = { label: Bi; value: Bi; quote?: string | null };
export type Extraction = {
  document_kind: "contract" | "labour_permit_or_visa" | "other";
  is_employment_document: boolean;
  document_language: string;
  clauses: { wage: string | null; hours: string | null; housing: string | null; fees_paid_by_worker: string | null; deductions: string | null; passport: string | null; return_ticket: string | null; termination: string | null; duration: string | null };
  destination_country: (typeof COUNTRIES)[number];
  employer_name: string | null;
  agency_name: string | null;
  agency_licence_no: string | null;
  job_title: string | null;
  monthly_wage: { amount: number | null; currency: string | null };
  hours_per_day: number | null;
  days_per_week: number | null;
  overtime_paid: "yes" | "no" | "unclear";
  housing: "provided" | "not_provided" | "unclear";
  food: "provided" | "not_provided" | "unclear";
  contract_months: number | null;
  deductions: MoneyItem[];
  worker_fees: MoneyItem[];
  passport_held_by_employer: "yes" | "no" | "unclear";
  return_ticket_paid_by: "employer" | "worker" | "unclear";
  employer_can_terminate_without_notice: "yes" | "no" | "unclear";
  worker_penalty_for_quitting: "yes" | "no" | "unclear";
  summary: Bi;
  key_terms: KeyTerm[];
  reading?: Reading;
};

/** The same schema without the long bilingual explanation. Used for documents read through translation. */
export const FactsSchema = ExtractionSchema.omit({ summary: true, key_terms: true });
export type Facts = Omit<Extraction, "summary" | "key_terms" | "reading">;

export type Severity = "high" | "medium" | "low";
export type Flag = {
  id: string;
  severity: Severity;
  title: Bi;
  why: Bi;
  action: Bi;
  question: Bi;
  evidence?: string;
  source: { label: string; url: string };
};

export type Verdict = "safe" | "risky" | "do_not_sign";

export type AgencyStatus = "active" | "blocked" | "suspended" | "inactive" | "expired";

export type AgencyCheck = {
  queried: string | null;
  queried_licence_no?: string | null;
  result: AgencyStatus | "not_found" | "not_given";
  matched?: { name: string; licence_no: string; status: AgencyStatus; district?: string; address?: string };
  /** how the record was found */
  by?: "licence_no" | "name";
  /** demo contracts have no real agency to look up; the page shows the live register search instead */
  skipped?: boolean;
  /** true when the status was read from DoFE's site at the moment of the check */
  live?: boolean;
  snapshot_date?: string;
};

/** What the recruiter promised, typed by the worker. Every field is optional. */
export type Promise_ = {
  job?: string;
  wage?: { amount: number; currency: string };
  hours_per_day?: number;
  contract_months?: number;
  fee_npr?: number;
};

export type Office = { name: Bi; contact: string; note: Bi };

export type Complaint = { subject: Bi; body: Bi; offices: Office[] };

export type AnalysisResult = {
  verdict: Verdict;
  terms: Extraction;
  flags: Flag[];
  questions: Bi[];
  complaint: Complaint;
  agency: AgencyCheck;
  promise?: Promise_ | null;
  seconds: number;
};
