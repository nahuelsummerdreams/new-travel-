-- Interesados: quién consultó y todavía no compró.
create type public.lead_status as enum ('open', 'won', 'lost');
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  name text not null check (btrim(name) <> '' and length(name) <= 120),
  phone text check (length(phone) <= 40),
  interest text check (length(interest) <= 160),
  notes text check (length(notes) <= 1000),
  follow_up_on date,
  status public.lead_status not null default 'open',
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_follow_idx on public.leads (organization_id, status, follow_up_on);
alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant select on public.leads to authenticated;
grant insert (organization_id, name, phone, interest, notes, follow_up_on) on public.leads to authenticated;
grant update (name, phone, interest, notes, follow_up_on, status, updated_at) on public.leads to authenticated;
create policy team_read on public.leads for select to authenticated using (organization_id = private.current_org());
create policy team_insert on public.leads for insert to authenticated with check (organization_id = private.current_org());
create policy team_update on public.leads for update to authenticated
  using (organization_id = private.current_org()) with check (organization_id = private.current_org());
create trigger audit after insert or update on public.leads for each row execute function private.audit();
