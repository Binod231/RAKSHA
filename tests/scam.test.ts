import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SCAM_QUESTIONS, scamResult, type ScamAnswers } from "../lib/scam";

const answers = (f: (q: (typeof SCAM_QUESTIONS)[number]) => "yes" | "no") => Object.fromEntries(SCAM_QUESTIONS.map((q) => [q.id, f(q)])) as ScamAnswers;

describe("permit scam check", () => {
  it("every answer that is not a warning sign gives no hits, and it never claims a permit is genuine", () => {
    const r = scamResult(answers((q) => (q.bad === "yes" ? "no" : "yes")));
    assert.equal(r.hits.length, 0);
    assert.equal(r.level, "none");
  });
  it("every warning answer gives stop", () => {
    const r = scamResult(answers((q) => q.bad));
    assert.equal(r.level, "stop");
    assert.equal(r.hits.length, SCAM_QUESTIONS.length);
  });
  it("counts unanswered questions", () => assert.equal(scamResult({}).unanswered, SCAM_QUESTIONS.length));
  it("only a medium warning gives check, not stop", () => {
    const only = SCAM_QUESTIONS.find((q) => q.severity === "medium")!;
    const r = scamResult(answers((q) => (q.id === only.id ? q.bad : q.bad === "yes" ? "no" : "yes")));
    assert.equal(r.level, "check");
  });
  it("not sure is never safe: it gives check and lists the question", () => {
    const safe = answers((q) => (q.bad === "yes" ? "no" : "yes"));
    const r = scamResult({ ...safe, [SCAM_QUESTIONS[0].id]: "unsure" });
    assert.equal(r.level, "check");
    assert.equal(r.unsure.length, 1);
    assert.equal(r.hits.length, 0);
  });
  it("not sure does not hide a real warning: stop stays stop", () => {
    const r = scamResult({ ...answers((q) => q.bad), [SCAM_QUESTIONS[0].id]: "unsure" });
    assert.equal(r.level, "stop");
  });
  it("every question cites a source with a link", () => {
    for (const q of SCAM_QUESTIONS) assert.match(q.source.url, /^https:\/\//, q.id);
  });
});
