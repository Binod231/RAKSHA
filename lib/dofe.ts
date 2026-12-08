import "server-only";

/**
 * Client for DoFE's public lookups (https://foreignjob.dofe.gov.np). Read-only, polite: short timeouts,
 * a small in-memory cache, and one request at a time from the sync job.
 */
const BASE = "https://foreignjob.dofe.gov.np/Home";
const UA = { "user-agent": "Raksha (hackathon project; reads the public register) +https://github.com/Binod231/RAKSHA" };

export type DofeAgency = {
  name: string;
  licence_no: string;
  status: string;
  district: string;
  address: string;
};

const STATUS: Record<string, string> = {
  active: "active",
  blocked: "blocked",
  suspended: "suspended",
  inactive: "inactive",
  "deactivated by system (renewal expired)": "expired",
};
export const mapStatus = (s: string) => STATUS[String(s).trim().toLowerCase()] ?? String(s).toLowerCase().replace(/[^a-z]/g, "");
const clean = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

/**
 * DoFE's lookups are erratic: the same query can take 0.1 s or 20 s, and a slow one sometimes returns an empty
 * body with status 200. So: one attempt per `timeoutMs`, an empty or non-JSON body counts as a failure, and one
 * retry is made if the overall `deadline` allows it.
 */
async function getJson(path: string, timeoutMs: number, deadline?: AbortSignal): Promise<unknown> {
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (deadline?.aborted) break;
    try {
      const signal = deadline ? AbortSignal.any([AbortSignal.timeout(timeoutMs), deadline]) : AbortSignal.timeout(timeoutMs);
      const res = await fetch(`${BASE}/${path}`, { headers: UA, signal, cache: "no-store" });
      if (!res.ok) throw new Error(`DoFE answered ${res.status}`);
      const text = await res.text();
      if (!text.trim()) throw new Error("DoFE answered with an empty body");
      return JSON.parse(text);
    } catch (e) {
      last = e;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw last instanceof Error ? last : new Error("DoFE request failed");
}

type Raw = { name?: string; permissionNo?: string; statusName?: string; district?: string; address?: string };
const toAgency = (r: Raw): DofeAgency | null => {
  const licence = clean(r.permissionNo);
  if (!licence) return null;
  return { name: clean(r.name), licence_no: licence, status: mapStatus(clean(r.statusName)), district: clean(r.district), address: clean(r.address) };
};

const cache = new Map<string, { at: number; rows: DofeAgency[] }>();
const TTL = 10 * 60 * 1000;

/** One quick attempt, for answering a user. Falls back to our copy if DoFE is slow. */
async function getLive(path: string, timeoutMs: number): Promise<unknown> {
  const res = await fetch(`${BASE}/${path}`, { headers: UA, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) throw new Error(`DoFE answered ${res.status}`);
  const text = await res.text();
  if (!text.trim()) throw new Error("DoFE answered with an empty body");
  return JSON.parse(text);
}

/** Live lookup of one agency by permission number or name. Returns null if DoFE cannot be reached. */
export async function liveAgencies(opts: { permissionNo?: string; name?: string }): Promise<DofeAgency[] | null> {
  const key = `${opts.permissionNo ?? ""}|${(opts.name ?? "").toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.rows;
  try {
    const qs = new URLSearchParams({ PermissionNo: opts.permissionNo ?? "", Name: opts.name ?? "", StatusID: "" });
    const raw = (await getLive(`Get_RecruitmentAgency?${qs}`, 4000)) as Raw[];
    const rows = raw.map(toAgency).filter((r): r is DofeAgency => !!r);
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), rows });
    return rows;
  } catch {
    return null;
  }
}

/** Whole register, for the scheduled sync. */
export async function allAgencies(deadline?: AbortSignal): Promise<DofeAgency[]> {
  const raw = (await getJson("Get_RecruitmentAgency?PermissionNo=&Name=&StatusID=", 28_000, deadline)) as Raw[];
  const seen = new Set<string>();
  return raw.map(toAgency).filter((r): r is DofeAgency => !!r && (seen.has(r.licence_no) ? false : (seen.add(r.licence_no), true)));
}

export type DofeProvider = { kind: "medical" | "orientation" | "insurance"; name: string; ref: string; status: string; district: string; address: string; detail: string };

// The medical list returns at most 100 rows per query, so it is read as the merge of many name searches.
// They are split into batches that each fit inside one request: DoFE answers slowly at times.
export const MEDICAL_QUERIES = [..."abcdefghijklmnopqrstuvwxyz0123456789", "hospital", "clinic", "health", "medical", "diagnostic", "center", "care", "lab"];
export const MEDICAL_BATCH = 6;
export const MEDICAL_BATCHES = Math.ceil(MEDICAL_QUERIES.length / MEDICAL_BATCH);

type Row = Record<string, unknown>;
const str = (v: unknown) => clean(v);

export async function medicalBatch(batch: number, deadline?: AbortSignal): Promise<DofeProvider[]> {
  const queries = MEDICAL_QUERIES.slice(batch * MEDICAL_BATCH, (batch + 1) * MEDICAL_BATCH);
  if (!queries.length) throw new Error(`no medical batch ${batch}`);
  const lists = await Promise.all(queries.map((q) => getJson(`Get_MedicalAgency?Name=${encodeURIComponent(q)}`, 24_000, deadline) as Promise<Row[]>));
  const byId = new Map<number, Row>();
  for (const rows of lists) for (const r of rows) byId.set(r.id as number, r);
  return [...byId.values()].map((r) => ({
    kind: "medical" as const,
    name: str(r.name),
    ref: String(r.id),
    status: mapStatus(str(r.statusName)),
    district: str(r.district),
    address: str(r.address),
    detail: "",
  }));
}

export async function orientationCentres(deadline?: AbortSignal): Promise<DofeProvider[]> {
  const ori = (await getJson("Get_OrientationAgency?DistrictID=&PermissionNo=&Name=&StatusID=", 28_000, deadline)) as Row[];
  const grouped = new Map<number, { r: Row; parts: Set<string> }>();
  for (const r of ori) {
    const e = grouped.get(r.orientationID as number) ?? { r, parts: new Set<string>() };
    for (const x of [r.clusterName, r.countryNames]) if (x) e.parts.add(str(x));
    grouped.set(r.orientationID as number, e);
  }
  return [...grouped.values()].map(({ r, parts }) => ({
    kind: "orientation" as const,
    name: str(r.orName),
    ref: String(r.orientationID),
    status: mapStatus(str(r.statusName)),
    district: str(r.district),
    address: str(r.address),
    detail: [r.approvedDate ? `approved ${r.approvedDate}` : "", ...parts].filter(Boolean).join(" · "),
  }));
}

export async function insurers(deadline?: AbortSignal): Promise<DofeProvider[]> {
  const rows = (await getJson("Get_Insurance?Name=", 28_000, deadline)) as Row[];
  return rows.map((r) => ({ kind: "insurance" as const, name: str(r.name), ref: String(r.id), status: mapStatus(str(r.statusName)), district: str(r.district), address: str(r.address), detail: "" }));
}
