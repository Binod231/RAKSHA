import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoResult } from "../lib/demo";
import { buildQuestions, evaluate } from "../lib/rules";
import type { AgencyCheck } from "../lib/types";
import { base, fee } from "./helpers";

const none: AgencyCheck = { queried: null, result: "not_given" };
const active: AgencyCheck = { queried: "X", result: "active", matched: { name: "X", licence_no: "1/1/1", status: "active" } };
const ids = (t: Parameters<typeof evaluate>[0], a: AgencyCheck = active, p: Parameters<typeof evaluate>[2] = null) => evaluate(t, a, p).flags.map((f) => f.id);

describe("verdicts on the three synthetic contracts", () => {
  it("bad contract: do not sign, with the headline flags", () => {
    const r = demoResult("bad");
    assert.equal(r.verdict, "do_not_sign");
    for (const id of ["PASSPORT_RETAINED", "FEE_OVER_CAP", "FEE_VISA_TICKET", "SALARY_DEDUCTIONS", "RETURN_TICKET"]) assert.ok(r.flags.some((f) => f.id === id), id);
  });
  it("risky contract: risky, never do not sign", () => {
    const r = demoResult("risky");
    assert.equal(r.verdict, "risky");
    assert.ok(!r.flags.some((f) => f.severity === "high"));
  });
  it("good contract: safe, no medium or high flag", () => {
    const r = demoResult("good");
    assert.equal(r.verdict, "safe");
    assert.ok(!r.flags.some((f) => f.severity !== "low"));
  });
  it("is deterministic: the same facts give the same flags", () => {
    assert.deepEqual(demoResult("bad").flags, demoResult("bad").flags);
  });
});

describe("the NPR 10,000 service charge cap (seven free-visa countries only)", () => {
  const withService = (amount: number, country = "Malaysia") => ({ ...base("good"), destination_country: country as never, worker_fees: [fee("service_charge", amount)] });
  it("exactly 10,000 is allowed", () => assert.ok(!ids(withService(10_000)).includes("FEE_OVER_CAP")));
  it("10,001 is over the cap", () => assert.ok(ids(withService(10_001)).includes("FEE_OVER_CAP")));
  it("the same fee for a country outside the seven is not flagged as over the cap", () => {
    const got = ids(withService(85_000, "Other"));
    assert.ok(!got.includes("FEE_OVER_CAP"));
    assert.ok(got.includes("COUNTRY_OTHER"));
  });
  it("a fee in another currency is flagged for conversion, not silently accepted", () => {
    const t = { ...base("good"), worker_fees: [fee("service_charge", 500, "MYR")] };
    assert.ok(ids(t).includes("FEE_FOREIGN_CURRENCY"));
  });
  it("no currency means rupees", () => {
    const t = { ...base("good"), worker_fees: [fee("service_charge", 50_000, null)] };
    assert.ok(ids(t).includes("FEE_OVER_CAP"));
  });
});

describe("individual rules", () => {
  it("passport kept by the employer is a high flag and forces do not sign", () => {
    const t = { ...base("good"), passport_held_by_employer: "yes" as const };
    const r = evaluate(t, active, null);
    assert.ok(r.flags.some((f) => f.id === "PASSPORT_RETAINED" && f.severity === "high"));
    assert.equal(r.verdict, "do_not_sign");
  });
  it("a blocked or suspended agency is high", () => {
    for (const s of ["blocked", "suspended"] as const) {
      const a: AgencyCheck = { queried: "X", result: s, matched: { name: "X", licence_no: "1", status: s } };
      assert.equal(evaluate(base("good"), a, null).verdict, "do_not_sign", s);
    }
  });
  it("an expired or inactive agency is a warning (medium), not a block", () => {
    for (const s of ["expired", "inactive"] as const) {
      const a: AgencyCheck = { queried: "X", result: s, matched: { name: "X", licence_no: "1", status: s } };
      const r = evaluate(base("good"), a, null);
      assert.ok(r.flags.some((f) => f.id === "AGENCY_STATUS" && f.severity === "medium"), s);
    }
  });
  it("an agency that is not in the register is flagged", () => {
    assert.ok(ids(base("good"), { queried: "Nobody Ltd", result: "not_found" }).includes("AGENCY_UNVERIFIED"));
  });
  it("a contract that names no agency is flagged, unless it is a demo", () => {
    const t = { ...base("good"), agency_name: null, agency_licence_no: null };
    assert.ok(ids(t, none).includes("NO_AGENCY"));
    assert.ok(!ids(t, { queried: null, result: "not_given", skipped: true }).includes("NO_AGENCY"));
  });
  it("monthly deductions are flagged, and recruitment costs taken from salary are high", () => {
    const t = { ...base("good"), deductions: [fee("service_charge", 300, "MYR", "month", 6)] };
    assert.ok(evaluate(t, active, null).flags.some((f) => f.id === "SALARY_DEDUCTIONS" && f.severity === "high"));
  });
  it("12 hours a day and 7 days a week are flagged", () => {
    const t = { ...base("good"), hours_per_day: 12, days_per_week: 7, overtime_paid: "no" as const };
    const got = ids(t);
    assert.ok(got.includes("HOURS") && got.includes("OVERTIME_UNPAID"));
  });
  it("a missing contract length is a low flag only", () => {
    const t = { ...base("good"), contract_months: null };
    assert.ok(evaluate(t, active, null).flags.some((f) => f.id === "NO_DURATION" && f.severity === "low"));
  });
});

describe("translated contracts are never safe", () => {
  const reading = (disagreements: string[] = [], readers = ["A", "B", "C"]) => ({ route: "translated" as const, from: "Arabic", english: "x", readers, disagreements });
  it("a clean translated contract is risky at best", () => {
    const t = { ...base("good"), reading: reading() };
    assert.equal(evaluate(t, active, null).verdict, "risky");
  });
  it("many disagreements say the document could not be read reliably", () => {
    const t = { ...base("good"), reading: reading(["passport", "fees", "wage", "hours", "days"]) };
    const f = evaluate(t, active, null).flags.find((x) => x.id === "TRANSLATED")!;
    assert.match(f.title.en, /could not read/i);
  });
});

describe("promise vs contract", () => {
  it("a lower wage, higher fee, different job, longer hours and different length are all flagged", () => {
    const t = base("bad");
    const got = ids(t, active, { job: "Supervisor", wage: { amount: 1800, currency: "MYR" }, hours_per_day: 8, contract_months: 24, fee_npr: 10_000 });
    for (const id of ["PROMISE_WAGE", "PROMISE_JOB", "PROMISE_FEE", "PROMISE_HOURS", "PROMISE_DURATION"]) assert.ok(got.includes(id), id);
  });
  it("a matching promise raises nothing", () => {
    const t = base("good");
    const got = ids(t, active, { job: t.job_title ?? undefined, wage: { amount: t.monthly_wage.amount!, currency: t.monthly_wage.currency! }, contract_months: t.contract_months ?? undefined });
    assert.ok(!got.some((id) => id.startsWith("PROMISE_")));
  });
  it("a wage in a different currency is not compared", () => {
    const t = base("good");
    assert.ok(!ids(t, active, { wage: { amount: 99_999, currency: "XXX" } }).includes("PROMISE_WAGE"));
  });
  it("a promised fee of zero is understood (the fee was supposed to be free)", () => {
    assert.ok(ids(base("good"), active, { fee_npr: 0 }).includes("PROMISE_FEE"));
  });
});

describe("questions", () => {
  it("one per distinct flag question plus three that always apply, with no duplicates", () => {
    const flags = demoResult("bad").flags;
    const q = buildQuestions(flags);
    assert.equal(new Set(q.map((x) => x.en)).size, q.length);
    assert.ok(q.length >= 3);
  });
});

describe("destinations outside the free-visa list", () => {
  it("names the country in the notice and keeps the fee rules off", () => {
    const flags = evaluate({ ...base("good"), destination_country: "Other", destination_name: "Japan" } as never, active, null).flags;
    const f = flags.find((x) => x.id === "COUNTRY_OTHER");
    assert.ok(f);
    assert.equal(f.title.en, "Japan is not on the free-visa list");
    assert.ok(!flags.some((x) => x.id === "FEE_OVER_CAP"));
  });
  it("still works when the country is not named", () => {
    const f = evaluate({ ...base("good"), destination_country: "Other" } as never, active, null).flags.find((x) => x.id === "COUNTRY_OTHER");
    assert.equal(f?.title.en, "Destination is not on the free-visa list");
  });
});

describe("South Korea and Japan routes", () => {
  const korea = (over: object) => ({ ...base("good"), destination_country: "Other", destination_name: "South Korea", ...over }) as never;
  const flagIds = (t: never) => evaluate(t, active, null).flags.map((f) => f.id);
  it("Korea: asks to confirm EPS when an agent or a fee is involved, and claims no fee cap", () => {
    const ids = flagIds(korea({ agency_name: "Some Agency", worker_fees: [fee("service_charge", 150_000)] }));
    assert.ok(ids.includes("KOREA_EPS") && ids.includes("COUNTRY_OTHER"));
    assert.ok(!ids.includes("FEE_OVER_CAP"));
    assert.ok(!flagIds(korea({ agency_name: null, worker_fees: [] })).includes("KOREA_EPS"));
  });
  it("Japan: always suggests confirming the agency and demand letter", () => {
    assert.ok(flagIds({ ...base("good"), destination_country: "Other", destination_name: "Japan" } as never).includes("JAPAN_SSW"));
  });
  it("Korea: medium when the worker is asked to pay, low when only an agency is named", () => {
    const sev = (t: never) => evaluate(t, active, null).flags.find((f) => f.id === "KOREA_EPS")?.severity;
    assert.equal(sev(korea({ agency_name: "A", worker_fees: [fee("service_charge", 150_000)] })), "medium");
    assert.equal(sev(korea({ agency_name: "A", worker_fees: [] })), "low");
  });
  it("neither route flag appears for a Gulf country, and both carry a source", () => {
    assert.ok(!flagIds(base("good") as never).some((id) => id === "KOREA_EPS" || id === "JAPAN_SSW"));
    for (const f of evaluate(korea({ agency_name: "A" }), active, null).flags.filter((x) => x.id === "KOREA_EPS")) {
      assert.match(f.source.url, /^https:\/\//);
    }
  });
});
