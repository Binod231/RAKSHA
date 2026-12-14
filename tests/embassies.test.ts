import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMBASSIES, embassyFor, telHref } from "../lib/embassies";
import { FREE_VISA_COUNTRIES } from "../lib/countries";

describe("embassy help", () => {
  it("covers all seven free-visa countries by the names contracts use", () => {
    for (const c of FREE_VISA_COUNTRIES) assert.ok(embassyFor(c), c);
  });
  it("has an official source and at least one contact for every embassy", () => {
    for (const e of EMBASSIES) {
      assert.match(e.source, /^https:\/\/[a-z]{2}\.nepalembassy\.gov\.np\//, e.country);
      assert.ok(e.contacts.length > 0, e.country);
      for (const c of e.contacts) if (c.kind === "email") assert.match(c.value, /^[\w.]+@[\w.]+$/, c.value);
    }
  });
  it("returns nothing for a country it does not list, so nothing is guessed", () => {
    assert.equal(embassyFor("Other"), null);
    assert.equal(embassyFor("romania"), null);
  });
  it("dials the printed number, turning a 00 prefix into +", () => {
    assert.equal(telHref("00966 114611108"), "tel:+966114611108");
    assert.equal(telHref("(00965) 25321603"), "tel:+96525321603");
    assert.equal(telHref("+971 2 634 4767"), "tel:+97126344767");
    assert.equal(telHref("010-7592-1448"), "tel:01075921448");
  });
});
