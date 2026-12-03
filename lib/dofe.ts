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

async function getJson(path: string, timeoutMs: number) {
  const res = await fetch(`${BASE}/${path}`, { headers: UA, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) throw new Error(`DoFE answered ${res.status}`);
  return res.json();
}

type Raw = { name?: string; permissionNo?: string; statusName?: string; district?: string; address?: string };
const toAgency = (r: Raw): DofeAgency | null => {
  const licence = clean(r.permissionNo);
  if (!licence) return null;
  return { name: clean(r.name), licence_no: licence, status: mapStatus(clean(r.statusName)), district: clean(r.district), address: clean(r.address) };
};

const cache = new Map<string, { at: number; rows: DofeAgency[] }>();
const TTL = 10 * 60 * 1000;

/** Live lookup of one agency by permission number or name. Returns null if DoFE cannot be reached. */
export async function liveAgencies(opts: { permissionNo?: string; name?: string }): Promise<DofeAgency[] | null> {
  const key = `${opts.permissionNo ?? ""}|${(opts.name ?? "").toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.rows;
  try {
    const qs = new URLSearchParams({ PermissionNo: opts.permissionNo ?? "", Name: opts.name ?? "", StatusID: "" });
    const raw: Raw[] = await getJson(`Get_RecruitmentAgency?${qs}`, 4000);
    const rows = raw.map(toAgency).filter((r): r is DofeAgency => !!r);
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), rows });
    return rows;
  } catch {
    return null;
  }
}

/** Whole register, for the scheduled sync. */
export async function allAgencies(): Promise<DofeAgency[]> {
  const raw: Raw[] = await getJson("Get_RecruitmentAgency?PermissionNo=&Name=&StatusID=", 40_000);
  const seen = new Set<string>();
  return raw.map(toAgency).filter((r): r is DofeAgency => !!r && (seen.has(r.licence_no) ? false : (seen.add(r.licence_no), true)));
}

export type DofeProvider = { kind: "medical" | "orientation" | "insurance"; name: string; ref: string; status: string; district: string; address: string; detail: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function allProviders(): Promise<DofeProvider[]> {
  const out: DofeProvider[] = [];
  // medical: at most 100 rows per query, so merge name searches
  const med = new Map<number, Record<string, unknown>>();
  const queries = [..."abcdefghijklmnopqrstuvwxyz0123456789", "hospital", "clinic", "health", "medical", "diagnostic", "center", "care", "lab"];
  for (let i = 0; i < queries.length; i += 5) {
    const batch = await Promise.all(queries.slice(i, i + 5).map((q) => getJson(`Get_MedicalAgency?Name=${encodeURIComponent(q)}`, 15_000) as Promise<Record<string, unknown>[]>));
    for (const rows of batch) for (const r of rows) med.set(r.id as number, r);
    await sleep(150);
  }
  for (const r of med.values())
    out.push({ kind: "medical", name: clean(r.name), ref: String(r.id), status: mapStatus(clean(r.statusName)), district: clean(r.district), address: clean(r.address), detail: "" });

  const ori = (await getJson("Get_OrientationAgency?DistrictID=&PermissionNo=&Name=&StatusID=", 20_000)) as Record<string, unknown>[];
  const grouped = new Map<number, { r: Record<string, unknown>; parts: Set<string> }>();
  for (const r of ori) {
    const e = grouped.get(r.orientationID as number) ?? { r, parts: new Set<string>() };
    for (const x of [r.clusterName, r.countryNames]) if (x) e.parts.add(clean(x));
    grouped.set(r.orientationID as number, e);
  }
  for (const { r, parts } of grouped.values())
    out.push({
      kind: "orientation",
      name: clean(r.orName),
      ref: String(r.orientationID),
      status: mapStatus(clean(r.statusName)),
      district: clean(r.district),
      address: clean(r.address),
      detail: [r.approvedDate ? `approved ${r.approvedDate}` : "", ...parts].filter(Boolean).join(" · "),
    });

  for (const r of (await getJson("Get_Insurance?Name=", 15_000)) as Record<string, unknown>[])
    out.push({ kind: "insurance", name: clean(r.name), ref: String(r.id), status: mapStatus(clean(r.statusName)), district: clean(r.district), address: clean(r.address), detail: "" });
  return out;
}
