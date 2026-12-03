-- create agencies
-- SAMPLE DATA ONLY. These are invented names for the demo, not real licensed agencies.
-- Real licence data must come from the Department of Foreign Employment (dofe.gov.np).
create table public.agencies (
  id         bigint generated always as identity primary key,
  name       text not null,
  licence_no text not null unique,
  status     text not null check (status in ('licensed', 'suspended', 'revoked')),
  note       text not null default '',
  is_sample  boolean not null default true
);

alter table public.agencies enable row level security;

create policy "agencies_read_all" on public.agencies for select
  to anon, authenticated using (true);   -- public reference data, no private columns

grant select on public.agencies to anon, authenticated;

insert into public.agencies (name, licence_no, status, note) values
  ('Himal Sample Manpower Pvt. Ltd.',   'SAMPLE-0001', 'licensed',  'Sample record for the demo'),
  ('Sagarmatha Sample Overseas Pvt. Ltd.', 'SAMPLE-0002', 'licensed',  'Sample record for the demo'),
  ('Koshi Sample Placement Services',   'SAMPLE-0003', 'licensed',  'Sample record for the demo'),
  ('Lumbini Sample International',      'SAMPLE-0004', 'suspended', 'Sample record: suspended for the demo'),
  ('Everest Quick Visa Sample Pvt. Ltd.', 'SAMPLE-0005', 'revoked',   'Sample record: revoked for the demo'),
  ('Gandaki Sample Recruitment Pvt. Ltd.', 'SAMPLE-0006', 'licensed',  'Sample record for the demo');
