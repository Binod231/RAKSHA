import type { AgencyCheck, AgencyStatus } from "./types";

export type AgencyRow = {
  name: string;
  licence_no: string;
  status: string;
  district?: string;
  address?: string;
};

/**
 * Invented agencies for the three demo contracts ONLY. They are labelled as sample data in the UI.
 * Real analysis uses the DoFE register snapshot in the `agencies` table.
 */
export const SAMPLE_AGENCIES: AgencyRow[] = [
  { name: "Himal Sample Manpower Pvt. Ltd.", licence_no: "SAMPLE-0001", status: "active" },
  { name: "Sagarmatha Sample Overseas Pvt. Ltd.", licence_no: "SAMPLE-0002", status: "active" },
  { name: "Koshi Sample Placement Services", licence_no: "SAMPLE-0003", status: "active" },
  { name: "Lumbini Sample International", licence_no: "SAMPLE-0004", status: "suspended" },
  { name: "Everest Quick Visa Sample Pvt. Ltd.", licence_no: "SAMPLE-0005", status: "blocked" },
];

const STOP = new Set(["pvt", "ltd", "private", "limited", "the", "and", "co", "company", "p", "l", "kathmandu"]);
export const nameTokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
const normNo = (s: string) => s.replace(/\s+/g, "").toLowerCase();

const toStatus = (s: string): AgencyStatus => s as AgencyStatus;

/** Pick the agency record for a document. A licence number match beats a name match. */
export function checkAgency(
  name: string | null | undefined,
  licenceNo: string | null | undefined,
  list: AgencyRow[],
  opts: { sample: boolean; snapshot?: string },
): AgencyCheck {
  const base = { queried: name?.trim() || null, queried_licence_no: licenceNo?.trim() || null, sample_data: opts.sample, snapshot_date: opts.snapshot };
  if (!base.queried && !base.queried_licence_no) return { ...base, result: "not_given" };

  const found = (row: AgencyRow, by: "licence_no" | "name"): AgencyCheck => ({
    ...base,
    result: toStatus(row.status),
    by,
    matched: { name: row.name.trim(), licence_no: row.licence_no, status: toStatus(row.status), district: row.district, address: row.address },
  });

  if (base.queried_licence_no) {
    const n = normNo(base.queried_licence_no);
    const hit = list.find((r) => normNo(r.licence_no) === n);
    if (hit) return found(hit, "licence_no");
  }
  if (base.queried) {
    const q = nameTokens(base.queried);
    const scored = list
      .map((row) => {
        const r = nameTokens(row.name);
        if (!r.length || !q.length) return { row, score: 0 };
        const overlap = r.filter((w) => q.includes(w)).length;
        return { row, score: overlap / Math.max(r.length, q.length) };
      })
      .filter((x) => x.score >= 0.75)
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    // Two different records that match equally well: do not guess.
    const tie = scored.find((x) => x !== best && x.score >= best?.score - 0.05 && x.row.status !== best.row.status);
    if (best && !tie) return found(best.row, "name");
  }
  return { ...base, result: "not_found" };
}
