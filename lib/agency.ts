import type { AgencyCheck } from "./types";

export type AgencyRow = { name: string; licence_no: string; status: string };

/**
 * SAMPLE DATA. Invented names, mirrored in migrations/*_create_agencies.sql.
 * The demo mode uses this copy; signed-in analysis reads the `agencies` table.
 */
export const SAMPLE_AGENCIES: AgencyRow[] = [
  { name: "Himal Sample Manpower Pvt. Ltd.", licence_no: "SAMPLE-0001", status: "licensed" },
  { name: "Sagarmatha Sample Overseas Pvt. Ltd.", licence_no: "SAMPLE-0002", status: "licensed" },
  { name: "Koshi Sample Placement Services", licence_no: "SAMPLE-0003", status: "licensed" },
  { name: "Lumbini Sample International", licence_no: "SAMPLE-0004", status: "suspended" },
  { name: "Everest Quick Visa Sample Pvt. Ltd.", licence_no: "SAMPLE-0005", status: "revoked" },
  { name: "Gandaki Sample Recruitment Pvt. Ltd.", licence_no: "SAMPLE-0006", status: "licensed" },
];

const STOP = new Set(["pvt", "ltd", "private", "limited", "the", "and", "co", "company", "services", "service", "sample"]);
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w));

export function checkAgency(name: string | null | undefined, list: AgencyRow[]): AgencyCheck {
  if (!name?.trim()) return { queried: null, result: "not_given", sample_data: true };
  const q = norm(name);
  let best: { row: AgencyRow; score: number } | undefined;
  for (const row of list) {
    const r = norm(row.name);
    if (!r.length || !q.length) continue;
    const overlap = r.filter((w) => q.includes(w)).length;
    const score = overlap / Math.max(r.length, q.length);
    if (!best || score > best.score) best = { row, score };
  }
  if (best && best.score >= 0.6) {
    const status = best.row.status as "licensed" | "suspended" | "revoked";
    return {
      queried: name,
      result: status,
      matched: { name: best.row.name, licence_no: best.row.licence_no, status },
      sample_data: true,
    };
  }
  return { queried: name, result: "not_found", sample_data: true };
}
