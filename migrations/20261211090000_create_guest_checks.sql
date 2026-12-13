-- guest checks
-- Lets someone check a contract without an account, within a small daily limit. No IP address is stored: only a
-- one-way HMAC of the network address and the UTC date, so a row cannot be traced back to an address or linked to
-- the same network on another day. Rows older than two days are deleted by the app. Guest results are not stored.
-- No policies: only the server (service role) reads or writes this table.
create table public.guest_checks (
  id         bigint generated always as identity primary key,
  key_hash   text not null,
  created_at timestamptz not null default now()
);
create index guest_checks_key_day_idx on public.guest_checks (key_hash, created_at);
create index guest_checks_day_idx on public.guest_checks (created_at);
alter table public.guest_checks enable row level security;
