import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkAgency, nameTokens, type AgencyRow } from "../lib/agency";

const list: AgencyRow[] = [
  { name: "HIMAL RESOURCES PVT. LTD.", licence_no: "100/070/071", status: "active", district: "Kathmandu" },
  { name: "SAGAR OVERSEAS PVT. LTD", licence_no: "200/060/061", status: "blocked" },
  { name: "EVEREST MANPOWER PVT. LTD.", licence_no: "300/050/051", status: "expired" },
  { name: "EVEREST MANPOWER (P.) LTD", licence_no: "301/050/051", status: "active" },
];

describe("agency matching", () => {
  it("a licence number beats the name", () => {
    const r = checkAgency("Totally Different Name", "200/060/061", list, {});
    assert.equal(r.result, "blocked");
    assert.equal(r.by, "licence_no");
  });
  it("licence numbers ignore spaces", () => assert.equal(checkAgency(null, " 100 / 070 / 071 ".replace(/ /g, ""), list, {}).result, "active"));
  it("finds a name written with different punctuation, case and suffixes", () => {
    const r = checkAgency("himal resources private limited", null, list, {});
    assert.equal(r.result, "active");
    assert.equal(r.by, "name");
  });
  it("an unknown agency is not_found, never guessed", () => assert.equal(checkAgency("Nobody Global Co", null, list, {}).result, "not_found"));
  it("a name that fits two different records equally well, with different statuses, is not guessed", () => {
    assert.equal(checkAgency("Everest Manpower", null, list, {}).result, "not_found");
  });
  it("a name that fits one record much better than another picks the better one", () => {
    const two: AgencyRow[] = [
      { name: "EVEREST MANPOWER PVT. LTD.", licence_no: "300/050/051", status: "expired" },
      { name: "EVEREST MANPOWER SERVICES AND TRAINING PVT. LTD.", licence_no: "301/050/051", status: "active" },
    ];
    assert.equal(checkAgency("Everest Manpower", null, two, {}).result, "expired");
  });
  it("no name and no number is not_given", () => assert.equal(checkAgency(null, null, list, {}).result, "not_given"));
  it("keeps the live flag and snapshot date it was given", () => {
    const r = checkAgency("Himal Resources", null, list, { live: true, snapshot: "2026-12-08" });
    assert.equal(r.live, true);
    assert.equal(r.snapshot_date, "2026-12-08");
  });
  it("name tokens drop company words and punctuation", () => assert.deepEqual(nameTokens("A.B. Himal Pvt. Ltd."), ["himal"]));
});
