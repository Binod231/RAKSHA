import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeReadings, parseJsonObject, passportHeldInText } from "../lib/merge";
import type { Facts } from "../lib/types";
import { base, fee } from "./helpers";

const facts = (over: Partial<Facts> = {}): Facts => {
  const { summary: _s, key_terms: _k, ...rest } = base("good");
  void _s; void _k;
  return { ...rest, ...over } as Facts;
};

describe("merging three readers", () => {
  it("a passport kept is kept if ANY reader sees it (a missed passport clause is the worst error)", () => {
    const { merged, disagreements } = mergeReadings([facts(), facts({ passport_held_by_employer: "yes" }), facts()]);
    assert.equal(merged.passport_held_by_employer, "yes");
    assert.ok(disagreements.includes("passport"));
  });
  it("unclear beats no, yes beats unclear", () => {
    assert.equal(mergeReadings([facts({ worker_penalty_for_quitting: "no" }), facts({ worker_penalty_for_quitting: "unclear" })]).merged.worker_penalty_for_quitting, "unclear");
    assert.equal(mergeReadings([facts({ worker_penalty_for_quitting: "unclear" }), facts({ worker_penalty_for_quitting: "yes" })]).merged.worker_penalty_for_quitting, "yes");
  });
  it("a fee seen by only one of three readers is dropped, but two of three is kept", () => {
    const one = mergeReadings([facts({ worker_fees: [fee("service_charge", 85_000)] }), facts({ worker_fees: [] }), facts({ worker_fees: [] })]);
    assert.equal(one.merged.worker_fees.length, 0);
    const two = mergeReadings([facts({ worker_fees: [fee("service_charge", 85_000)] }), facts({ worker_fees: [fee("service_charge", 85_000)] }), facts({ worker_fees: [] })]);
    assert.equal(two.merged.worker_fees.length, 1);
    assert.ok(two.disagreements.includes("fees"));
  });
  it("with only two readers every fee is kept", () => {
    const r = mergeReadings([facts({ worker_fees: [fee("visa", 40_000)] }), facts({ worker_fees: [] })]);
    assert.equal(r.merged.worker_fees.length, 1);
  });
  it("the worker-unfriendlier reading wins for hours, return ticket and housing", () => {
    const r = mergeReadings([facts({ hours_per_day: 8, return_ticket_paid_by: "employer", housing: "provided" }), facts({ hours_per_day: 12, return_ticket_paid_by: "worker", housing: "not_provided" })]);
    assert.equal(r.merged.hours_per_day, 12);
    assert.equal(r.merged.return_ticket_paid_by, "worker");
    assert.equal(r.merged.housing, "not_provided");
  });
  it("wage: the most common reading wins, a tie goes to the lower wage", () => {
    const w = (a: number) => facts({ monthly_wage: { amount: a, currency: "MYR" } });
    assert.equal(mergeReadings([w(1200), w(1200), w(1800)]).merged.monthly_wage.amount, 1200);
    assert.equal(mergeReadings([w(1800), w(1200)]).merged.monthly_wage.amount, 1200);
  });
  it("a permit is recognised when at least half the readers say so", () => {
    const kind = (k: Facts["document_kind"]) => facts({ document_kind: k });
    assert.equal(mergeReadings([kind("labour_permit_or_visa"), kind("contract")]).merged.document_kind, "labour_permit_or_visa");
    assert.equal(mergeReadings([kind("labour_permit_or_visa"), kind("contract"), kind("contract")]).merged.document_kind, "contract");
  });
  it("agreement lists no disagreements", () => assert.deepEqual(mergeReadings([facts(), facts(), facts()]).disagreements, []));
});

describe("'the company keeps the passport' found in plain English text", () => {
  const yes = [
    "The Company keeps the worker's passport during the contract period.",
    "Passport: The company shall hold the Employee's passport for safekeeping.",
    "The passport is retained by the employer.",
  ];
  const no = [
    "The Employee keeps his own passport.",
    "Passport: the worker keeps his passport at all times.",
    "The company shall not hold or keep the employee's passport.",
    "The company is responsible for the renewal of the passport.",
    "The employer may not retain the passport.",
  ];
  for (const t of yes) it(`finds: ${t}`, () => assert.equal(passportHeldInText(t), true));
  for (const t of no) it(`ignores: ${t}`, () => assert.equal(passportHeldInText(t), false));
});

describe("JSON pulled out of model text", () => {
  it("handles fences, prose around it, trailing commas and nesting", () => {
    assert.deepEqual(parseJsonObject('```json\n{"a":1,"b":[1,2,],}\n```'), { a: 1, b: [1, 2] });
    assert.deepEqual(parseJsonObject('Here: {"a":{"b":3}} done'), { a: { b: 3 } });
  });
  it("rejects what is not an object", () => {
    for (const bad of ["no json", "[1,2]", '{"a":', ""]) assert.throws(() => parseJsonObject(bad), bad);
  });
});
