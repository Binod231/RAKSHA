import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { destinationOf } from "../lib/destinations";
import { helpFor } from "../lib/embassies";
import { MISSION_CONTACTS, missionFor } from "../lib/missions";
import { COVERAGE, MISSIONS } from "../lib/missions-data";

describe("which Nepali mission serves a country", () => {
  it("names the embassy that is in the country, and the one that also serves a country without its own", () => {
    assert.equal(missionFor("Japan")?.resident, true);
    assert.equal(missionFor("Spain")?.resident, true);
    for (const [country, city] of [["Poland", "Berlin"], ["Romania", "Berlin"], ["Malta", "Madrid"], ["Iraq", "Kuwait City"], ["Netherlands", "Brussels"], ["Singapore", "Bangkok"], ["Cyprus", "Tel Aviv"], ["Turkey", "New Delhi"], ["Lebanon", "Cairo"], ["Hong Kong", "Hong Kong"]] as const) {
      const m = missionFor(country);
      assert.ok(m?.mission.name.includes(city), `${country} -> ${m?.mission.name}`);
      assert.equal(m?.resident, country === "Hong Kong");
    }
    assert.match(missionFor("Italy")!.mission.name, /Geneva/);
    assert.match(missionFor("Croatia")!.mission.name, /Vienna/);
  });
  it("knows the Ministry's spellings, not only ours", () => {
    for (const n of ["Türkiye", "The Netherlands", "Republic of Palau", "Togo/Togolese Republic"]) assert.ok(missionFor(n), n);
  });
  it("gives nothing for a country the Ministry lists no mission for", () => {
    assert.equal(missionFor("Atlantis"), null);
    assert.equal(missionFor("Bermuda"), null);
  });
  it("covers at least 90% of the countries in DoFE's latest report", () => {
    const report = JSON.parse(readFileSync(new URL("./fixtures/dofe-asoj-2083.json", import.meta.url), "utf8")).countries as { name: string }[];
    const names = [...new Set(report.map((c) => destinationOf(c.name).en))];
    const covered = names.filter((n) => missionFor(n)).length;
    assert.ok(covered / names.length >= 0.9, `${covered} of ${names.length}`);
  });
});

describe("mission data", () => {
  it("every mission has an https site, and every country points to a mission that exists", () => {
    for (const [id, m] of Object.entries(MISSIONS)) assert.match(m.site, /^https:\/\/[a-z.]+\.gov\.np$/, id);
    for (const [name, id] of Object.entries(COVERAGE)) assert.ok(MISSIONS[id], `${name} -> ${id}`);
  });
  it("every recorded contact is a plain email or an international number, with an https source", () => {
    for (const [id, { contacts, source }] of Object.entries(MISSION_CONTACTS)) {
      assert.match(source, /^https:\/\//, id);
      for (const c of contacts) {
        if (c.kind === "email") assert.match(c.value, /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/, `${id} ${c.value}`);
        else assert.match(c.value, /^(\+|00)\d[\d ]{6,}$/, `${id} ${c.value}`);
      }
    }
  });
  it("shows a known embassy's contacts, a serving mission's website, and nothing invented", () => {
    assert.ok(helpFor("UAE")!.contacts.length > 0 && helpFor("UAE")!.resident);
    const pl = helpFor("Poland")!;
    assert.equal(pl.resident, false);
    assert.ok(pl.contacts.some((c) => c.value === "consular.berlin@mofa.gov.np"));
    assert.equal(helpFor("Bermuda"), null);
  });
});
