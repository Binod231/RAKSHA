import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keepCountryName, LenientExtraction, toNumber } from "../lib/lenient";
import { normaliseFacts } from "../lib/normalise";
import { ExtractionSchema } from "../lib/types";
import { explain } from "../lib/explain";
import { base, fee } from "./helpers";

describe("tolerant parsing of the model's answer", () => {
  it("numbers written as text", () => {
    assert.equal(toNumber("1,200 MYR"), 1200);
    assert.equal(toNumber("8 hours"), 8);
    assert.equal(toNumber("eight"), null);
    assert.equal(toNumber(NaN), null);
  });
  const messy = {
    document_kind: "Contract", is_employment_document: "true", destination_country: "Dubai, United Arab Emirates",
    monthly_wage: { amount: "1,200", currency: "AED" }, hours_per_day: "8 hours", contract_months: "24 months",
    overtime_paid: "Not stated", housing: "Yes", passport_held_by_employer: "Yes", return_ticket_paid_by: "Company",
    employer_can_terminate_without_notice: "N/A", deductions: [{ category: "Visa Fee", per: "Monthly", amount: "300" }, "junk", null],
    worker_fees: [{ category: "recruitment_fee", amount: 85000, currency: "NPR" }], summary: "plain string", key_terms: "oops",
  };
  it("the strict schema rejects the messy answer, the tolerant one repairs it", () => {
    assert.equal(ExtractionSchema.safeParse(messy).success, false);
    const r = LenientExtraction.parse(messy);
    assert.equal(r.destination_country, "UAE");
    assert.deepEqual(r.monthly_wage, { amount: 1200, currency: "AED" });
    assert.equal(r.hours_per_day, 8);
    assert.equal(r.contract_months, 24);
    assert.equal(r.housing, "provided");
    assert.equal(r.passport_held_by_employer, "yes");
    assert.equal(r.return_ticket_paid_by, "employer");
    assert.equal(r.deductions.length, 1);
    assert.equal(r.deductions[0].category, "visa");
    assert.equal(r.worker_fees[0].category, "service_charge");
    assert.deepEqual(r.key_terms, []);
  });
  it("what it cannot understand becomes unclear, never no", () => {
    const r = LenientExtraction.parse({ overtime_paid: "Not stated", employer_can_terminate_without_notice: "N/A", passport_held_by_employer: 5 });
    assert.equal(r.overtime_paid, "unclear");
    assert.equal(r.employer_can_terminate_without_notice, "unclear");
    assert.equal(r.passport_held_by_employer, "unclear");
    assert.equal(r.worker_penalty_for_quitting, "unclear"); // missing key
  });
  it("never throws on odd input", () => {
    for (const v of [{}, { monthly_wage: "lots", deductions: "x" }, { destination_country: 7 }, { overtime_paid: null }]) assert.ok(LenientExtraction.safeParse(v).success);
  });
  it("countries: known synonyms map, others become Other, blank becomes Unknown", () => {
    const c = (v: unknown) => LenientExtraction.parse({ destination_country: v }).destination_country;
    assert.equal(c("KSA (Riyadh)"), "Saudi Arabia");
    assert.equal(c("Doha"), "Qatar");
    assert.equal(c("Japan"), "Other");
    assert.equal(c(""), "Unknown");
  });
  it("countries outside the list keep their name", () => {
    const r = LenientExtraction.parse({ destination_country: "Other", destination_name: "  Japan " });
    assert.equal(r.destination_country, "Other");
    assert.equal(r.destination_name, "Japan");
    // a country written straight into destination_country is copied to destination_name, not lost
    const k = LenientExtraction.parse(keepCountryName({ destination_country: "South Korea" }));
    assert.equal(k.destination_country, "Other");
    assert.equal(k.destination_name, "South Korea");
    // a listed country, or junk, gives no name
    assert.equal(LenientExtraction.parse(keepCountryName({ destination_country: "Dubai" })).destination_name, null);
    assert.ok(!/[<>]/.test(LenientExtraction.parse({ destination_name: "<b>Japan</b>" }).destination_name ?? ""));
    assert.equal(LenientExtraction.parse({ destination_country: "Other", destination_name: "Other" }).destination_name, null);
  });
});

describe("destination name fallback", () => {
  const japan = { ...base("good"), destination_country: "Other" as const, destination_name: null, job_title: "Line worker", key_terms: [], summary: { ne: "", en: "" } };
  it("reads the country from the extracted terms when the model left the name empty", () => {
    const t = normaliseFacts({ ...japan, key_terms: [{ label: { ne: "", en: "Destination" }, value: { ne: "", en: "Japan" } }] } as never) as { destination_name?: string | null };
    assert.equal(t.destination_name, "Japan");
    const u = normaliseFacts({ ...japan, clauses: { ...japan.clauses, duration: "36 months in Aichi, Japan" } } as never) as { destination_name?: string | null };
    assert.equal(u.destination_name, "Japan");
  });
  it("does not guess when two countries appear or none does", () => {
    const two = normaliseFacts({ ...japan, job_title: "Cook, Japan or Poland" } as never) as { destination_name?: string | null };
    assert.equal(two.destination_name ?? null, null);
    const none = normaliseFacts({ ...japan } as never) as { destination_name?: string | null };
    assert.equal(none.destination_name ?? null, null);
  });
  it("longest name wins and listed countries are untouched", () => {
    const k = normaliseFacts({ ...japan, job_title: "Welder in South Korea" } as never) as { destination_name?: string | null };
    assert.equal(k.destination_name, "South Korea");
    const uae = normaliseFacts({ ...japan, destination_country: "UAE", job_title: "Cook in Japan" } as never) as { destination_name?: string | null };
    assert.equal(uae.destination_name ?? null, null);
  });
});
describe("rules that fix known model slips", () => {
  it("a one-time fee filed as a salary deduction moves to the worker fees", () => {
    const t = normaliseFacts({ ...base("good"), deductions: [fee("service_charge", 10_000, "NPR", "once")], worker_fees: [] });
    assert.equal(t.deductions.length, 0);
    assert.equal(t.worker_fees.length, 1);
  });
  it("a monthly deduction stays a deduction", () => {
    const t = normaliseFacts({ ...base("good"), deductions: [fee("other", 300, "MYR", "month", 6)] });
    assert.equal(t.deductions.length, 1);
  });
  it("no duplicate fee when it is already listed", () => {
    const t = normaliseFacts({ ...base("good"), deductions: [fee("visa", 40_000)], worker_fees: [fee("visa", 40_000)] });
    assert.equal(t.worker_fees.length, 1);
  });
  const dur = (months: number | null, duration: string | null) => normaliseFacts({ ...base("good"), contract_months: months, clauses: { ...base("good").clauses, duration } }).contract_months;
  it("a probation or notice sentence is not a contract length", () => {
    assert.equal(dur(6, "the Company may end this offer without notice during the probation period of six (6) months"), null);
    assert.equal(dur(1, "Either party may give 30 days notice"), null);
  });
  it("a real term is kept, even if probation is mentioned", () => {
    assert.equal(dur(24, "Term: two years, including a probation period of 3 months"), 24);
    assert.equal(dur(36, "The contract shall run for 36 months, with a 3 month probation"), 36);
  });
  it("a length with no quoted sentence is dropped", () => {
    assert.equal(dur(12, null), null);
    assert.equal(dur(12, ""), null);
    assert.equal(dur(12, "null"), null);
  });
});

describe("fixed-template explanation (used for translated contracts)", () => {
  it("is Nepali and English, mentions the passport first when it is kept, and never uses model text", () => {
    const e = explain(base("bad"));
    assert.match(e.summary.en, /passport/i);
    assert.match(e.summary.ne, /पासपोर्ट/);
    assert.ok(e.key_terms.length >= 6);
    assert.ok(e.key_terms.every((k) => k.label.ne && k.label.en && k.value.ne && k.value.en));
  });
});
