import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { moneyView } from "../lib/calc";
import { digits, fmt } from "../lib/format";
import { isNpr } from "../lib/currency";
import { base, fee } from "./helpers";

describe("money card", () => {
  it("bad sample: asked 125,000, 115,000 not allowed, take-home 900 after 300 a month", () => {
    const m = moneyView(base("bad"));
    assert.equal(m.feesAskedNpr, 125_000);
    assert.equal(m.mustNotPayNpr, 115_000); // visa 40,000 + (85,000 - 10,000)
    assert.equal(m.monthlyDeduction, 300);
    assert.equal(m.takeHome, 900);
    assert.equal(m.totalDeducted, 1800);
  });
  it("a 10,000 service charge alone leaves nothing that is not allowed", () => {
    const m = moneyView({ ...base("good"), worker_fees: [fee("service_charge", 10_000)] });
    assert.equal(m.mustNotPayNpr, 0);
  });
  it("outside the seven countries nothing is called not allowed", () => {
    const m = moneyView({ ...base("bad"), destination_country: "Other" });
    assert.equal(m.mustNotPayNpr, 0);
    assert.equal(m.feesAskedNpr, 125_000);
  });
  it("fees in another currency are not added to the rupee total", () => {
    const m = moneyView({ ...base("good"), worker_fees: [fee("service_charge", 10_000), fee("other", 500, "MYR")] });
    assert.equal(m.feesAskedNpr, 10_000);
    assert.equal(m.otherCurrencyFees, true);
  });
  it("deductions in a different currency from the wage are not subtracted", () => {
    const m = moneyView({ ...base("bad"), deductions: [fee("other", 300, "QAR", "month", 6)] });
    assert.equal(m.takeHome, undefined);
  });
});

describe("number and currency helpers", () => {
  it("Nepali digits only in Nepali mode", () => {
    assert.equal(digits(1234, "ne"), "१२३४");
    assert.equal(digits(1234, "en"), "1234");
    assert.equal(fmt(125000, "ne"), "१२५,०००");
  });
  it("rupees are recognised in English, Nepali and Arabic wording; other currencies are not", () => {
    for (const c of ["NPR", "npr", "Rs.", "रु", "रुपैयाँ", "Nepali rupees", "روبية نيبالية", null, ""]) assert.equal(isNpr(c as string | null), true, String(c));
    for (const c of ["MYR", "QAR", "AED", "SAR", "INR", "Indian rupees"]) assert.equal(isNpr(c), false, c);
  });
});
