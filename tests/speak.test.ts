import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoResult } from "../lib/demo";
import { chunk, flagSpeech, pickVoice, resultSpeech, verdictLine } from "../lib/speak";

const voice = (lang: string) => ({ lang, name: lang }) as SpeechSynthesisVoice;

describe("voice choice", () => {
  it("prefers a Nepali voice, whatever the separator", () => {
    assert.deepEqual(pickVoice([voice("hi-IN"), voice("ne_NP")], "ne").exact, true);
    assert.equal(pickVoice([voice("hi-IN"), voice("ne-NP")], "ne").voice?.lang, "ne-NP");
  });
  it("falls back to Hindi and says it is a stand-in", () => {
    const p = pickVoice([voice("en-US"), voice("hi-IN")], "ne");
    assert.equal(p.voice?.lang, "hi-IN");
    assert.equal(p.exact, false);
  });
  it("returns no voice when nothing fits, never a wrong language", () => {
    assert.equal(pickVoice([voice("en-US"), voice("fr-FR")], "ne").voice, null);
    assert.equal(pickVoice([voice("hi-IN")], "en").voice, null);
  });
});

describe("chunking long text for speech", () => {
  it("keeps every character and splits on sentence ends", () => {
    const text = "पहिलो वाक्य। दोस्रो वाक्य। " + "तेस्रो ".repeat(60) + "। चौथो।";
    const parts = chunk(text, 80);
    assert.ok(parts.length > 1);
    assert.equal(parts.join(" ").replace(/\s+/g, ""), text.replace(/\s+/g, ""));
  });
  it("returns one chunk for short text", () => {
    assert.deepEqual(chunk("Do not sign."), ["Do not sign."]);
  });
});

describe("what is read aloud", () => {
  const bad = demoResult("bad");
  it("the verdict line states the money in Nepali digits", () => {
    const l = verdictLine(bad, "ne");
    assert.match(l, /वटा रातो झण्डा/);
    assert.match(l, /रु /);
    assert.doesNotMatch(l, /[0-9]/);
  });
  it("the result speech starts with the verdict and names the main problems", () => {
    const s = resultSpeech(bad, "en");
    assert.ok(s.startsWith("Do not sign."));
    assert.match(s, /Main problems:/);
  });
  it("a flag reads its title, why and action", () => {
    const f = bad.flags[0];
    const s = flagSpeech(f, "en");
    assert.ok(s.includes(f.title.en) && s.includes(f.why.en) && s.includes(f.action.en));
  });
  it("a clean contract reports no flags and no list of problems", () => {
    const good = demoResult("good");
    assert.match(resultSpeech(good, "en"), /No red flags/);
  });
});
