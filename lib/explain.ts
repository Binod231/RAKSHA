import { destinationLabel } from "./destinations";
import { digits } from "./format";
import type { Bi, Extraction } from "./types";

/**
 * Builds the plain-language summary and key terms from extracted facts, with fixed Nepali and English wording.
 * Used for documents read through translation, so the Nepali never depends on a model's translation skill.
 */
type Facts = Omit<Extraction, "summary" | "key_terms">;

const D = (n: number | string) => digits(n, "ne");
const COUNTRY: Record<string, string> = {
  Malaysia: "मलेसिया", Qatar: "कतार", "Saudi Arabia": "साउदी अरब", UAE: "संयुक्त अरब इमिरेट्स",
  Kuwait: "कुवेत", Bahrain: "बहराइन", Oman: "ओमान", Other: "अन्य देश", Unknown: "देश नखुलेको",
};
const CAT: Record<string, Bi> = {
  service_charge: { ne: "सेवा शुल्क", en: "service charge" },
  visa: { ne: "भिसा शुल्क", en: "visa fee" },
  air_ticket: { ne: "हवाई टिकट", en: "air ticket" },
  medical: { ne: "स्वास्थ्य जाँच", en: "medical test" },
  training: { ne: "तालिम", en: "training" },
  insurance_or_welfare: { ne: "बीमा / कल्याण कोष", en: "insurance or welfare fund" },
  deposit: { ne: "धरौटी", en: "deposit" },
  other: { ne: "अन्य शुल्क", en: "other fee" },
};
const money = (a: number | null, c: string | null) => (a == null ? null : `${c ?? ""} ${a}`.trim());
const list = (items: { category: string; amount: number | null; currency: string | null; per?: string; months?: number | null }[]): Bi => {
  const parts = items.map((i) => {
    const m = money(i.amount, i.currency) ?? "";
    const per = i.per === "month" ? { ne: " प्रतिमहिना", en: " a month" } : { ne: "", en: "" };
    const months = i.per === "month" && i.months ? { ne: ` (${D(i.months)} महिना)`, en: ` (${i.months} months)` } : { ne: "", en: "" };
    return {
      ne: `${CAT[i.category]?.ne ?? i.category} ${D(m)}${per.ne}${months.ne}`,
      en: `${CAT[i.category]?.en ?? i.category} ${m}${per.en}${months.en}`,
    };
  });
  return { ne: parts.map((p) => p.ne).join("; "), en: parts.map((p) => p.en).join("; ") };
};

type Term = Extraction["key_terms"][number];

export function explain(t: Facts): { summary: Bi; key_terms: Term[] } {
  const terms: Term[] = [];
  const add = (label: Bi, value: Bi, quote?: string | null) => terms.push({ label, value, quote: quote ?? null });
  const c = t.clauses;

  if (t.destination_country !== "Unknown") {
    const d = destinationLabel(t.destination_country, t.destination_name);
    add({ ne: "गन्तव्य", en: "Destination" }, { ne: COUNTRY[t.destination_country] ?? d.ne, en: d.en });
  }
  if (t.job_title) add({ ne: "काम", en: "Job" }, { ne: t.job_title, en: t.job_title });
  const wage = money(t.monthly_wage.amount, t.monthly_wage.currency);
  if (wage) add({ ne: "मासिक तलब", en: "Monthly wage" }, { ne: D(wage), en: wage }, c.wage);
  if (t.contract_months != null) add({ ne: "सम्झौताको अवधि", en: "Contract length" }, { ne: `${D(t.contract_months)} महिना`, en: `${t.contract_months} months` });
  if (t.hours_per_day != null || t.days_per_week != null)
    add(
      { ne: "कामको समय", en: "Working hours" },
      {
        ne: `${t.hours_per_day != null ? `दिनमा ${D(t.hours_per_day)} घण्टा` : ""}${t.days_per_week != null ? `, हप्तामा ${D(t.days_per_week)} दिन` : ""}`.replace(/^, /, ""),
        en: `${t.hours_per_day != null ? `${t.hours_per_day} hours a day` : ""}${t.days_per_week != null ? `, ${t.days_per_week} days a week` : ""}`.replace(/^, /, ""),
      },
      c.hours,
    );
  add(
    { ne: "ओभरटाइम", en: "Overtime" },
    t.overtime_paid === "yes"
      ? { ne: "भुक्तानी हुन्छ", en: "Paid" }
      : t.overtime_paid === "no"
        ? { ne: "तलबमै समावेश, छुट्टै भुक्तानी हुँदैन", en: "Included in the wage, not paid separately" }
        : { ne: "उल्लेख छैन", en: "Not stated" },
  );
  add(
    { ne: "बस्ने ठाउँ", en: "Housing" },
    t.housing === "provided"
      ? { ne: "कम्पनीले दिने", en: "Provided by the company" }
      : t.housing === "not_provided"
        ? { ne: "दिइँदैन", en: "Not provided" }
        : { ne: "उल्लेख छैन वा अस्पष्ट", en: "Not stated or unclear" },
    c.housing,
  );
  add(
    { ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" },
    t.worker_fees.length ? list(t.worker_fees) : { ne: "कुनै उल्लेख छैन", en: "None stated" },
    c.fees_paid_by_worker,
  );
  add(
    { ne: "तलबबाट कटौती", en: "Salary deductions" },
    t.deductions.length ? list(t.deductions) : { ne: "कुनै उल्लेख छैन", en: "None stated" },
    c.deductions,
  );
  add(
    { ne: "पासपोर्ट", en: "Passport" },
    t.passport_held_by_employer === "yes"
      ? { ne: "कम्पनीले राख्ने", en: "The company keeps it" }
      : t.passport_held_by_employer === "no"
        ? { ne: "तपाईंले आफैं राख्ने", en: "You keep it" }
        : { ne: "उल्लेख छैन", en: "Not stated" },
    c.passport,
  );
  add(
    { ne: "फर्कने टिकट", en: "Return ticket" },
    t.return_ticket_paid_by === "employer"
      ? { ne: "रोजगारदाताले तिर्ने", en: "Paid by the employer" }
      : t.return_ticket_paid_by === "worker"
        ? { ne: "तपाईंले तिर्ने", en: "You pay" }
        : { ne: "उल्लेख छैन", en: "Not stated" },
    c.return_ticket,
  );
  add(
    { ne: "सम्झौता अन्त्य", en: "Ending the contract" },
    t.employer_can_terminate_without_notice === "yes" || t.worker_penalty_for_quitting === "yes"
      ? {
          ne: `${t.employer_can_terminate_without_notice === "yes" ? "कम्पनीले सूचना बिना अन्त्य गर्न सक्छ। " : ""}${t.worker_penalty_for_quitting === "yes" ? "तपाईंले छाडे जरिबाना लाग्छ।" : ""}`.trim(),
          en: `${t.employer_can_terminate_without_notice === "yes" ? "The company can end it without notice. " : ""}${t.worker_penalty_for_quitting === "yes" ? "You pay a penalty if you leave." : ""}`.trim(),
        }
      : t.employer_can_terminate_without_notice === "no" && t.worker_penalty_for_quitting === "no"
        ? { ne: "सूचना दिएर अन्त्य गर्न सकिन्छ, जरिबाना छैन", en: "Can be ended with notice, no penalty" }
        : { ne: "उल्लेख छैन वा अस्पष्ट", en: "Not stated or unclear" },
    c.termination,
  );

  // Summary: second person, the most worrying facts first.
  const worries: Bi[] = [];
  if (t.passport_held_by_employer === "yes") worries.push({ ne: "पासपोर्ट कम्पनीले राख्नेछ", en: "the company keeps your passport" });
  if (t.worker_fees.length) worries.push({ ne: "तपाईंले शुल्क तिर्नुपर्नेछ", en: "you must pay fees" });
  if (t.deductions.length) worries.push({ ne: "तलबबाट कटौती हुनेछ", en: "money is deducted from your salary" });
  if (t.worker_penalty_for_quitting === "yes") worries.push({ ne: "छाडे जरिबाना लाग्छ", en: "you pay a penalty if you leave" });
  const dest = destinationLabel(t.destination_country, t.destination_name);
  const where = t.destination_country !== "Unknown" && dest.known ? dest.en : "";
  const whereNe = t.destination_country !== "Unknown" && dest.known ? dest.ne : "विदेश";
  const wageText = wage ? wage : "";
  const summary: Bi = {
    ne: `${worries.length ? `ध्यान दिनुहोस्: ${worries.map((w) => w.ne).join(", ")}। ` : ""}यो ${whereNe}मा ${t.job_title ?? "काम"}को सम्झौता हो${t.contract_months != null ? `, ${D(t.contract_months)} महिनाको` : ""}${wageText ? `, मासिक तलब ${D(wageText)}` : ""}।`,
    en: `${worries.length ? `Watch out: ${worries.map((w) => w.en).join(", ")}. ` : ""}This is a contract for ${t.job_title ?? "work"}${where ? ` in ${where}` : " abroad"}${t.contract_months != null ? ` for ${t.contract_months} months` : ""}${wageText ? ` at ${wageText} a month` : ""}.`,
  };
  return { summary, key_terms: terms };
}
