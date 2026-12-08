// Builds a migration that loads DoFE's public recruitment-agency register.
// Source: https://foreignjob.dofe.gov.np/Home/RecruitmentAgency (public lookup, JSON behind the page).
// Only business facts are kept: name, permission number, district, address, status. No phone, e-mail or
// proprietor data. Run once per refresh:  node scripts/import-agencies.mjs migrations/<new file>.sql
import fs from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("usage: node scripts/import-agencies.mjs <migration .sql>");
const URL = "https://foreignjob.dofe.gov.np/Home/Get_RecruitmentAgency?PermissionNo=&Name=&StatusID=";
const res = await fetch(URL, { headers: { "user-agent": "Raksha hackathon project (one-time register snapshot)" } });
if (!res.ok) throw new Error(`DoFE answered ${res.status}`);
const rows = await res.json();

const STATUS = {
  Active: "active",
  Blocked: "blocked",
  Suspended: "suspended",
  Inactive: "inactive",
  "Deactivated By System (Renewal Expired)": "expired",
};
const q = (s) => `'${String(s ?? "").replace(/\s+/g, " ").trim().replace(/'/g, "''")}'`;
const seen = new Set();
const values = [];
for (const r of rows) {
  const status = STATUS[r.statusName];
  const no = String(r.permissionNo ?? "").trim();
  if (!status || !no || seen.has(no)) continue;
  seen.add(no);
  values.push(`(${q(r.name)}, ${q(no)}, ${q(status)}, ${q(r.district)}, ${q(r.address)})`);
}
const today = new Date().toISOString().slice(0, 10);
const sql = `-- load DoFE agency register
-- Snapshot of the public register at https://foreignjob.dofe.gov.np/Home/RecruitmentAgency taken ${today}.
-- ${values.length} agencies. Statuses are DoFE's own. Always confirm on the DoFE site before relying on it.
alter table public.agencies drop constraint if exists agencies_status_check;
delete from public.agencies where is_sample;  -- remove the invented demo rows
alter table public.agencies add column district text not null default '';
alter table public.agencies add column address text not null default '';
alter table public.agencies add column source_url text not null default 'https://foreignjob.dofe.gov.np/Home/RecruitmentAgency';
alter table public.agencies add column snapshot_date date not null default date '${today}';
alter table public.agencies add constraint agencies_status_check
  check (status in ('active','blocked','suspended','inactive','expired'));
create index agencies_name_idx on public.agencies (lower(name));
insert into public.agencies (name, licence_no, status, district, address, note, is_sample) values
${values.map((v) => v.replace(/\)$/, ", '', false)")).join(",\n")};
`;
fs.writeFileSync(out, sql);
console.log(`wrote ${values.length} agencies to ${out}`);
const counts = {};
for (const r of rows) counts[r.statusName] = (counts[r.statusName] ?? 0) + 1;
console.log(counts);
