import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DISTRICTS, districtId, PROVINCES } from "../lib/districts";
import { byProvince, defaultPeriod, ranks, type Period } from "../lib/migration";
import { SyncPayload } from "../lib/migration-sync";
import { centroid } from "../lib/geo";
import { destinationOf, mergeCountries } from "../lib/destinations";
import { destinationChecks, isFreeVisaDestination } from "../lib/destination-rules";
import { DISTRICT_PATHS, PROVINCE_PATHS } from "../lib/nepal-map";

// The real Asoj 2083 table as scripts/migration/fetch-dofe.py reads it from DoFE's monthly report.
const asoj = () => JSON.parse(readFileSync(new URL("./fixtures/dofe-asoj-2083.json", import.meta.url), "utf8"));

describe("districts and map", () => {
  it("has 77 districts in 7 provinces, each with a map outline", () => {
    assert.equal(DISTRICTS.length, 77);
    assert.equal(PROVINCES.length, 7);
    for (const d of DISTRICTS) assert.ok(DISTRICT_PATHS[d.id]?.d.startsWith("M"), d.id);
    for (const p of PROVINCES) assert.ok(PROVINCE_PATHS[p.id]?.d.startsWith("M"), p.id);
  });
  it("maps the spellings used by DoFE, the ministry and the map data to one id", () => {
    assert.equal(districtId("CHITWAN"), districtId("Chitawan"));
    assert.equal(districtId("KAVREPALANCHOK"), districtId("Kabhrepalanchok"));
    assert.equal(districtId("NAWALPARASI EAST"), "nawalparasi-east");
    assert.equal(districtId("Nawalparasi"), "nawalparasi-west");
    assert.equal(districtId("Tehrathum"), districtId("Terhathum"));
    assert.equal(districtId("Atlantis"), null);
  });
});

describe("sync payload check", () => {
  it("accepts the real DoFE table", () => {
    const r = SyncPayload.safeParse(asoj());
    assert.ok(r.success, JSON.stringify(!r.success && r.error.issues.slice(0, 2)));
    assert.equal(r.data!.period.total_all, 73765);
  });
  it("refuses a table with a district missing", () => {
    const p = asoj();
    p.districts.pop();
    assert.equal(SyncPayload.safeParse(p).success, false);
  });
  it("refuses rows that do not add up to the report total", () => {
    const p = asoj();
    p.districts[0].all_total += 1;
    p.districts[0].all_male += 1;
    assert.equal(SyncPayload.safeParse(p).success, false);
  });
  it("refuses men and women that do not add up", () => {
    const p = asoj();
    p.districts[0].new_female += 1;
    assert.equal(SyncPayload.safeParse(p).success, false);
  });
  it("refuses a source that is not DoFE's or the ministry's", () => {
    const p = asoj();
    p.period.source_url = "https://example.com/x.pdf";
    assert.equal(SyncPayload.safeParse(p).success, false);
  });
});

describe("totals", () => {
  it("province totals add up to the national total", () => {
    const p = asoj();
    const t = byProvince(p.districts);
    assert.equal(Object.values(t).reduce((s, x) => s + x.all_total, 0), 73765);
    assert.equal(Object.values(t).reduce((s, x) => s + x.new_total, 0), p.period.total_new);
  });
  it("ranks largest first and lets ties share a rank", () => {
    assert.deepEqual(ranks({ a: 5, b: 9, c: 5, d: 1 }), { b: 1, a: 2, c: 2, d: 4 });
  });
  it("shows the latest year first (it has destinations by province), and the latest month when there is no year", () => {
    const p = (key: string, kind: Period["kind"], end: string) => ({ key, kind, end_date: end }) as Period;
    assert.equal(defaultPeriod([p("fy-2079-80", "year", "2023-07-16"), p("fy-2080-81", "year", "2024-07-15"), p("bs-2083-06", "month", "2026-10-17")])?.key, "fy-2080-81");
    assert.equal(defaultPeriod([p("bs-2083-05", "month", "2026-09-16"), p("bs-2083-06", "month", "2026-10-17")])?.key, "bs-2083-06");
  });
});

describe("map centre points", () => {
  it("finds the centre of a square", () => {
    const [x, y] = centroid("M0 0L10 0L10 10L0 10Z");
    assert.ok(Math.abs(x - 5) < 1e-9 && Math.abs(y - 5) < 1e-9);
  });
  it("uses the largest ring when a place has a small separate piece", () => {
    const [x] = centroid("M100 100L101 100L101 101Z M0 0L10 0L10 10L0 10Z");
    assert.ok(Math.abs(x - 5) < 1e-9);
  });
  it("puts every district's label inside its own outline box", () => {
    for (const d of DISTRICTS) {
      const [x, y] = centroid(DISTRICT_PATHS[d.id].d);
      const [x0, y0, x1, y1] = DISTRICT_PATHS[d.id].box;
      assert.ok(x >= x0 && x <= x1 && y >= y0 && y <= y1, d.id);
    }
  });
});

describe("destination countries", () => {
  it("merges DoFE's duplicate spellings and keeps the national total", () => {
    const p = asoj();
    const merged = mergeCountries(p.countries);
    assert.ok(merged.length < p.countries.length);
    assert.equal(merged.reduce((s, c) => s + c.all_total, 0), 73765);
    assert.equal(merged.filter((c) => c.country === "cambodia").length, 1);
    assert.equal(merged[0].country, "uae");
  });
  it("maps the names DoFE uses to one country", () => {
    assert.equal(destinationOf("Republic of Korea").id, "south-korea");
    assert.equal(destinationOf("Combodia").id, destinationOf("Cambodia").id);
    assert.equal(destinationOf("Slovakia(Republic of Slovak)").id, "slovakia");
    assert.equal(destinationOf("REPUBLIC OF SEYCHELLES").id, "seychelles");
    assert.equal(destinationOf("UAE").side, "west");
    assert.equal(destinationOf("Malaysia").side, "east");
  });
  it("names every country in DoFE's report in Nepali, and draws none that is not on the map", () => {
    for (const c of asoj().countries as { name: string }[]) {
      const d = destinationOf(c.name);
      assert.notEqual(d.ne, d.en, c.name);
    }
    assert.equal(destinationOf("Bangladesh").side, null);
    assert.equal(destinationOf("Spain").ne, "स्पेन");
  });
  it("keeps an unknown country under a readable name and does not draw it", () => {
    const d = destinationOf("FRENCH POLYNESIA");
    assert.equal(d.en, "French Polynesia");
    assert.equal(d.side, null);
  });
  it("refuses countries that do not add up to the report total", () => {
    const p = asoj();
    p.countries[0].all_total += 1;
    p.countries[0].all_male += 1;
    assert.equal(SyncPayload.safeParse(p).success, false);
  });
});

describe("before-you-sign checks on the map", () => {
  it("gives the seven free-visa countries the employer-pays and fee-cap rules", () => {
    for (const id of ["uae", "qatar", "saudi-arabia", "kuwait", "oman", "bahrain", "malaysia"]) {
      assert.ok(isFreeVisaDestination(id), id);
      const ids = destinationChecks(id).map((c) => c.id);
      assert.ok(ids.includes("free-visa") && ids.includes("fee-cap"), id);
    }
  });
  it("never claims the fee cap for other countries", () => {
    for (const id of ["japan", "south-korea", "romania", "croatia", "mauritius"]) {
      assert.equal(isFreeVisaDestination(id), false, id);
      const ids = destinationChecks(id).map((c) => c.id);
      assert.ok(ids.includes("not-free-visa") && !ids.includes("fee-cap"), id);
    }
  });
  it("Korea and Japan get one sourced, hedged route check each, and no fee cap", () => {
    assert.ok(destinationChecks("south-korea").some((c) => c.id === "eps-korea" && /epsnepal\.gov\.np/.test(c.source.url)));
    assert.ok(destinationChecks("japan").some((c) => c.id === "japan-ssw" && /mofa\.go\.jp/.test(c.source.url)));
    assert.ok(!destinationChecks("romania").some((c) => c.id === "eps-korea" || c.id === "japan-ssw"));
  });
  it("always checks the passport and the agency, and cites a source for every line", () => {
    for (const id of ["uae", "japan"]) {
      const checks = destinationChecks(id);
      assert.ok(checks.some((c) => c.id === "passport") && checks.some((c) => c.id === "agency"));
      for (const c of checks) assert.match(c.source.url, /^https:\/\//);
    }
  });
});
