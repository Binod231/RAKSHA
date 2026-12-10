import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parsePromise } from "../lib/promise";

describe("promise input validation (untrusted browser input)", () => {
  it("accepts a normal promise", () => {
    const p = parsePromise(JSON.stringify({ job: "Supervisor", wage: { amount: "1,800", currency: "myr" }, hours_per_day: "8", contract_months: 24, fee_npr: "10000" }));
    assert.deepEqual(p, { job: "Supervisor", wage: { amount: 1800, currency: "MYR" }, hours_per_day: 8, contract_months: 24, fee_npr: 10_000 });
  });
  it("a fee of 0 is kept: it means the fee was supposed to be free", () => assert.equal(parsePromise(JSON.stringify({ fee_npr: 0 }))?.fee_npr, 0));
  it("an empty fee is not a zero fee", () => assert.equal(parsePromise(JSON.stringify({ fee_npr: "" })), null));
  it("garbage, empty and oversized input become null", () => {
    for (const bad of ["", "not json", "[]", "null", "5", JSON.stringify({}), "x".repeat(2001), undefined, null, 5]) assert.equal(parsePromise(bad), null);
  });
  it("rejects absurd numbers and bad currencies", () => {
    assert.equal(parsePromise(JSON.stringify({ hours_per_day: 99, contract_months: 9999, wage: { amount: -5, currency: "MYR" } })), null);
    assert.equal(parsePromise(JSON.stringify({ wage: { amount: 100, currency: "MYRX" } })), null);
  });
  it("trims and caps text, and ignores unknown keys", () => {
    const p = parsePromise(JSON.stringify({ job: "  " + "a".repeat(200), evil: "<script>" }));
    assert.equal(p?.job?.length, 80);
    assert.ok(!("evil" in (p as object)));
  });
});
