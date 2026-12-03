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
});

/** What the model must return. Facts only: the code, not the model, decides what is a red flag. */
export const ExtractionSchema = z.object({
  is_employment_document: z.boolean(),
  document_language: z.string(),
  destination_country: z.enum(COUNTRIES),
  employer_name: z.string().nullable(),
  agency_name: z.string().nullable(),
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
export type Extraction = z.infer<typeof ExtractionSchema>;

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

export type AgencyCheck = {
  queried: string | null;
  result: "licensed" | "suspended" | "revoked" | "not_found" | "not_given";
  matched?: { name: string; licence_no: string; status: string };
  sample_data: true;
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
  seconds: number;
};
