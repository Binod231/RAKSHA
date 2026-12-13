import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LESSONS, score } from "../lib/lessons";

describe("know before you go", () => {
  it("has six lessons, each in both languages with an https source", () => {
    assert.equal(LESSONS.length, 6);
    for (const l of LESSONS) {
      for (const b of [l.title, l.body, l.quiz.question, l.quiz.explain, ...l.quiz.options]) assert.ok(b.ne.trim() && b.en.trim(), l.id);
      assert.match(l.source.url, /^https:\/\//, l.id);
    }
  });
  it("has exactly one right answer per question, and it is not always in the same place", () => {
    for (const l of LESSONS) assert.ok(l.quiz.answer >= 0 && l.quiz.answer < l.quiz.options.length, l.id);
    assert.ok(new Set(LESSONS.map((l) => l.quiz.answer)).size > 1);
  });
  it("keeps the facts the rules engine uses: the NPR 10,000 limit and DoFE's toll-free 1140", () => {
    const fees = LESSONS.find((l) => l.id === "fees")!;
    assert.match(fees.body.en, /NPR 10,000/);
    assert.match(fees.body.ne, /रु १०,०००/);
    const complain = LESSONS.find((l) => l.id === "complain")!;
    assert.match(complain.body.en, /\b1140\b/);
    assert.match(complain.body.ne, /११४०/);
    assert.doesNotMatch(complain.body.ne, /१११४०/);
  });
  it("scores answers", () => {
    assert.equal(score(LESSONS.map((l) => l.quiz.answer)), 6);
    assert.equal(score(LESSONS.map(() => null)), 0);
  });
});
