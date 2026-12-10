import "server-only";
import { nameTokens, type AgencyRow } from "./agency";
import { liveAgencies, type DofeAgency } from "./dofe";
import { hasPublicBackendConfiguration, publicClient } from "./server";
import { applyAgencies } from "./syncdb";

export type Candidates = { rows: (AgencyRow & { snapshot_date?: string })[]; live: boolean };

/**
 * Candidate rows for one document. Tries DoFE's site first so the status is current (and stores any change);
 * if DoFE cannot be reached it falls back to our last copy of the register.
 */
export async function agencyCandidates(name?: string | null, licenceNo?: string | null): Promise<Candidates> {
  const attempts: { permissionNo?: string; name?: string }[] = [];
  if (licenceNo?.trim()) attempts.push({ permissionNo: licenceNo.trim().replace(/\s+/g, "") });
  const tokens = name ? nameTokens(name).sort((a, b) => b.length - a.length) : [];
  if (tokens[0]) attempts.push({ name: tokens[0] });
  let reached = false;
  const live: DofeAgency[] = [];
  for (const a of attempts) {
    const rows = await liveAgencies(a);
    if (rows) {
      reached = true;
      live.push(...rows);
    }
  }
  if (reached) {
    const seen = new Set<string>();
    const rows = live.filter((r) => (seen.has(r.licence_no) ? false : (seen.add(r.licence_no), true)));
    applyAgencies(rows.slice(0, 40)).catch((e) => console.error("live apply failed", e instanceof Error ? e.message : e));
    return { rows: rows.map((r) => ({ ...r, snapshot_date: new Date().toISOString().slice(0, 10) })), live: true };
  }
  return { rows: await dbCandidates(name, licenceNo), live: false };
}

const COLS = "name, licence_no, status, district, address, snapshot_date";

async function dbCandidates(name?: string | null, licenceNo?: string | null) {
  if (!hasPublicBackendConfiguration()) return [];
  const db = publicClient();
  const out: (AgencyRow & { snapshot_date?: string })[] = [];
  if (licenceNo?.trim()) {
    const { data } = await db.from("agencies").select(COLS).eq("licence_no", licenceNo.trim().replace(/\s+/g, "")).limit(5);
    out.push(...((data as typeof out | null) ?? []));
  }
  const tokens = name ? nameTokens(name).sort((a, b) => b.length - a.length) : [];
  for (const t of tokens.slice(0, 2)) {
    if (!/^[a-z0-9]+$/.test(t)) continue; // tokens are already [a-z0-9]; no wildcard or quote can get through
    const { data } = await db.from("agencies").select(COLS).ilike("name", `%${t}%`).limit(300);
    out.push(...((data as typeof out | null) ?? []));
  }
  const seen = new Set<string>();
  return out.filter((r) => (seen.has(r.licence_no) ? false : (seen.add(r.licence_no), true)));
}
