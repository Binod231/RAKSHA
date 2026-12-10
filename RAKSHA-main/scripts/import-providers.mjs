// Builds a migration that loads DoFE's public lists of approved medical centres, orientation (pre-departure
// training) centres and insurance companies. Source: https://foreignjob.dofe.gov.np (public lookups).
// Only business facts are kept: name, reference number, district, address, status, approval details.
// No phone, e-mail or proprietor data.   node scripts/import-providers.mjs migrations/<new file>.sql
import fs from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("usage: node scripts/import-providers.mjs <migration .sql>");
const B = "https://foreignjob.dofe.gov.np/Home";
const UA = { "user-agent": "Raksha hackathon project (one-time register snapshot)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (path) => {
  const r = await fetch(`${B}/${path}`, { headers: UA });
  if (!r.ok) throw new Error(`DoFE answered ${r.status} for ${path}`);
  return r.json();
};

// The medical list returns at most 100 rows per query, so merge name searches until the total is reached.
const medical = new Map();
let total = 0;
for (const q of [..."abcdefghijklmnopqrstuvwxyz0123456789", "hospital", "clinic", "health", "medical", "diagnostic", "center", "care", "lab"]) {
  const rows = await get(`Get_MedicalAgency?Name=${encodeURIComponent(q)}`);
  for (const r of rows) medical.set(r.id, r);
  total = Math.max(total, rows[0]?.rowTotal ?? 0);
  await sleep(300);
}
const first = await get("Get_MedicalAgency?Name=");
total = Math.max(total, first[0]?.rowTotal ?? 0);
if (medical.size < total) console.warn(`WARNING: got ${medical.size} of ${total} medical centres`);

const orientation = await get("Get_OrientationAgency?DistrictID=&PermissionNo=&Name=&StatusID=");
const insurance = await get("Get_Insurance?Name=");

const q = (s) => `'${String(s ?? "").replace(/\s+/g, " ").trim().replace(/'/g, "''")}'`;
const status = (s) => String(s ?? "").toLowerCase().replace(/[^a-z]/g, "") || "unknown";
const rows = [];
for (const r of medical.values()) rows.push(["medical", r.name, String(r.id), status(r.statusName), r.district, r.address, ""]);
// An orientation centre appears once per country cluster: merge the rows by id.
const byOrientation = new Map();
for (const r of orientation) {
  const e = byOrientation.get(r.orientationID) ?? { r, parts: new Set() };
  for (const x of [r.clusterName, r.countryNames]) if (x) e.parts.add(String(x).trim());
  byOrientation.set(r.orientationID, e);
}
for (const { r, parts } of byOrientation.values())
  rows.push([
    "orientation",
    r.orName,
    String(r.orientationID),
    status(r.statusName),
    r.district,
    r.address,
    [r.approvedDate ? `approved ${r.approvedDate}` : "", ...parts].filter(Boolean).join(" · "),
  ]);
for (const r of insurance) rows.push(["insurance", r.name, String(r.id), status(r.statusName), r.district, r.address, ""]);

const today = new Date().toISOString().slice(0, 10);
const sql = `-- load dofe providers
-- Snapshot of DoFE's public lists of approved medical centres, orientation centres and insurers, taken ${today}.
-- Source: https://foreignjob.dofe.gov.np  (${medical.size} medical, ${byOrientation.size} orientation, ${insurance.length} insurance)
create table public.providers (
  id            bigint generated always as identity primary key,
  kind          text not null check (kind in ('medical', 'orientation', 'insurance')),
  name          text not null,
  ref           text not null,
  status        text not null,
  district      text not null default '',
  address       text not null default '',
  detail        text not null default '',
  snapshot_date date not null default date '${today}',
  unique (kind, ref)
);
create index providers_name_idx on public.providers (kind, lower(name));
alter table public.providers enable row level security;
create policy "providers_read_all" on public.providers for select to anon, authenticated using (true);
grant select on public.providers to anon, authenticated;
insert into public.providers (kind, name, ref, status, district, address, detail) values
${rows.map((r) => `(${r.map(q).join(", ")})`).join(",\n")};
`;
fs.writeFileSync(out, sql);
console.log(`wrote ${rows.length} providers: ${medical.size} medical, ${byOrientation.size} orientation, ${insurance.length} insurance`);
