-- add promise to analyses
-- What the recruiter promised (typed by the worker), compared with the contract. Optional.
alter table public.analyses add column promise jsonb;
