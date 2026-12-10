-- create analyses
-- One row per analysed contract. The raw file is never stored: only the extracted terms and results.
-- Rows are inserted by the server (service_role) after it verifies the signed-in user, so the
-- browser can read, delete and share its own rows but cannot forge or edit results.
create table public.analyses (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            text not null default auth.uid(),
  title               text not null default '',
  destination_country text,
  verdict             text not null check (verdict in ('safe', 'risky', 'do_not_sign')),
  summary             jsonb not null default '{}'::jsonb,
  extracted_terms     jsonb not null default '{}'::jsonb,
  red_flags           jsonb not null default '[]'::jsonb,
  questions           jsonb not null default '[]'::jsonb,
  complaint_draft     jsonb not null default '{}'::jsonb,
  agency_check        jsonb not null default '{}'::jsonb,
  flag_count          integer not null default 0,
  analysis_seconds    numeric,
  share_token         text unique,
  created_at          timestamptz not null default now()
);

create index analyses_owner_id_idx on public.analyses (owner_id, created_at desc);

alter table public.analyses enable row level security;

create policy "analyses_select_own" on public.analyses for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "analyses_update_own" on public.analyses for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "analyses_delete_own" on public.analyses for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Users may read their rows, change only the share token, and delete them. No insert grant.
grant select, delete on public.analyses to authenticated;
grant update (share_token) on public.analyses to authenticated;
