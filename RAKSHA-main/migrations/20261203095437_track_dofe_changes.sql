-- track dofe changes
-- Keeps the register fresh: each sync records when a record was last seen and writes a row to
-- agency_changes whenever DoFE adds a record or changes a status. Public read, written only by the server.
alter table public.agencies add column last_seen_at timestamptz;
alter table public.agencies add column status_changed_at timestamptz;
alter table public.providers add column last_seen_at timestamptz;
alter table public.providers add column status_changed_at timestamptz;

create table public.agency_changes (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('agency', 'medical', 'orientation', 'insurance')),
  ref        text not null,
  name       text not null,
  old_status text,                 -- null when DoFE added the record
  new_status text not null,
  changed_at timestamptz not null default now()
);
create index agency_changes_at_idx on public.agency_changes (changed_at desc);
alter table public.agency_changes enable row level security;
create policy "agency_changes_read_all" on public.agency_changes for select to anon, authenticated using (true);
grant select on public.agency_changes to anon, authenticated;

create table public.sync_runs (
  id          bigint generated always as identity primary key,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  ok          boolean,
  summary     jsonb not null default '{}'::jsonb
);
alter table public.sync_runs enable row level security;
create policy "sync_runs_read_all" on public.sync_runs for select to anon, authenticated using (true);
grant select on public.sync_runs to anon, authenticated;
