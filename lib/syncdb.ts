import "server-only";
import { adminClient } from "./server";
import type { DofeAgency, DofeProvider } from "./dofe";

const AGENCY_STATUSES = new Set(["active", "blocked", "suspended", "inactive", "expired"]);
const today = () => new Date().toISOString().slice(0, 10);
const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

type Db = ReturnType<typeof adminClient>;

/**
 * Current status of the given agencies. The deployed backend's firewall blocks long IN (...) lists, so a big
 * batch is read as whole pages; a small batch (a live lookup) uses short IN lists. Errors are never ignored:
 * a failed read would make every agency look new.
 */
async function loadExisting(db: Db, nos: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const take = (rows: unknown) => {
    for (const e of (rows as { licence_no: string; status: string }[] | null) ?? []) out.set(e.licence_no, e.status);
  };
  if (nos.length > 60) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("agencies").select("licence_no, status").order("licence_no").range(from, from + 999);
      if (error) throw new Error(`agencies read failed: ${error.code ?? error.message}`);
      take(data);
      if (!data || data.length < 1000) break;
    }
  } else {
    for (const part of chunk(nos, 20)) {
      const { data, error } = await db.from("agencies").select("licence_no, status").in("licence_no", part);
      if (error) throw new Error(`agencies read failed: ${error.code ?? error.message}`);
      take(data);
    }
  }
  return out;
}

export type Applied = { seen: number; added: number; changed: number; skipped: number };

/** Upsert agencies from DoFE. Records an agency_changes row for every new agency and every status change. */
export async function applyAgencies(rows: DofeAgency[]): Promise<Applied> {
  const db = adminClient();
  const valid = rows.filter((r) => r.name && AGENCY_STATUSES.has(r.status));
  const out: Applied = { seen: valid.length, added: 0, changed: 0, skipped: rows.length - valid.length };
  const now = new Date().toISOString();

  const existing = await loadExisting(db, valid.map((r) => r.licence_no));
  const changes: { kind: string; ref: string; name: string; old_status: string | null; new_status: string }[] = [];
  const changedNos: string[] = [];
  for (const r of valid) {
    const old = existing.get(r.licence_no);
    if (old === undefined) {
      out.added++;
      changes.push({ kind: "agency", ref: r.licence_no, name: r.name, old_status: null, new_status: r.status });
      changedNos.push(r.licence_no);
    } else if (old !== r.status) {
      out.changed++;
      changes.push({ kind: "agency", ref: r.licence_no, name: r.name, old_status: old, new_status: r.status });
      changedNos.push(r.licence_no);
    }
  }
  for (const part of chunk(valid, 400)) {
    const { error } = await db.from("agencies").upsert(
      part.map((r) => ({ name: r.name, licence_no: r.licence_no, status: r.status, district: r.district, address: r.address, is_sample: false, last_seen_at: now, snapshot_date: today() })),
      { onConflict: "licence_no" },
    );
    if (error) throw new Error(`agencies upsert failed: ${error.code ?? error.message}`);
  }
  if (changedNos.length) {
    for (const part of chunk(changedNos, 20)) {
      const { error } = await db.from("agencies").update({ status_changed_at: now }).in("licence_no", part);
      if (error) throw new Error(`status_changed_at update failed: ${error.code ?? error.message}`);
    }
    const { error } = await db.from("agency_changes").insert(changes);
    if (error) throw new Error(`agency_changes insert failed: ${error.code ?? error.message}`);
  }
  return out;
}

/** Upsert medical, orientation and insurance providers the same way. */
export async function applyProviders(rows: DofeProvider[]): Promise<Applied> {
  const db = adminClient();
  const valid = rows.filter((r) => r.name && r.status);
  const out: Applied = { seen: valid.length, added: 0, changed: 0, skipped: rows.length - valid.length };
  const now = new Date().toISOString();

  const existing = new Map<string, string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("providers").select("kind, ref, status").range(from, from + 999);
    if (error) throw new Error(`providers read failed: ${error.code ?? error.message}`);
    const page = (data as { kind: string; ref: string; status: string }[] | null) ?? [];
    for (const e of page) existing.set(`${e.kind}|${e.ref}`, e.status);
    if (page.length < 1000) break;
  }
  const changes: { kind: string; ref: string; name: string; old_status: string | null; new_status: string }[] = [];
  const changedKeys: DofeProvider[] = [];
  for (const r of valid) {
    const old = existing.get(`${r.kind}|${r.ref}`);
    if (old === undefined) out.added++;
    else if (old !== r.status) out.changed++;
    else continue;
    changes.push({ kind: r.kind, ref: r.ref, name: r.name, old_status: old ?? null, new_status: r.status });
    changedKeys.push(r);
  }
  for (const part of chunk(valid, 400)) {
    const { error } = await db.from("providers").upsert(
      part.map((r) => ({ kind: r.kind, ref: r.ref, name: r.name, status: r.status, district: r.district, address: r.address, detail: r.detail, last_seen_at: now, snapshot_date: today() })),
      { onConflict: "kind,ref" },
    );
    if (error) throw new Error(`providers upsert failed: ${error.code ?? error.message}`);
  }
  for (const r of changedKeys) await db.from("providers").update({ status_changed_at: now }).eq("kind", r.kind).eq("ref", r.ref);
  if (changes.length) {
    const { error } = await db.from("agency_changes").insert(changes);
    if (error) throw new Error(`agency_changes insert failed: ${error.code ?? error.message}`);
  }
  return out;
}
