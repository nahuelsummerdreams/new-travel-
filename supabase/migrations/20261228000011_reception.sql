-- Recepción puede cargar documentación; editar y borrar sigue siendo de los socios.
create policy team_insert on public.passenger_documents for insert to authenticated
  with check (organization_id = private.current_org());
create policy "docs: equipo sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'passenger-documents' and (storage.foldername(name))[1] = private.current_org()::text);

-- Plan de cuotas de una reserva.
create table public.installments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  reservation_id uuid not null,
  number int not null check (number between 1 and 24),
  due_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  -- Lo que ya estaba pagado al armar el plan: las cuotas cubren solo lo posterior.
  base_paid numeric(14,2) not null default 0,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  unique (reservation_id, number),
  foreign key (organization_id, reservation_id) references public.reservations (organization_id, id) on delete cascade
);
create index installments_due_idx on public.installments (organization_id, due_date);
alter table public.installments enable row level security;
revoke all on public.installments from anon, authenticated;
grant select on public.installments to authenticated;
create policy team_read on public.installments for select to authenticated using (organization_id = private.current_org());
create trigger audit after insert or delete on public.installments for each row execute function private.audit();

-- Divide el saldo actual en cuotas mensuales iguales (los centavos sobrantes van en la última). Reemplaza el plan anterior.
create function public.set_payment_plan(p_reservation_id uuid, p_count int, p_first_due date) returns void
language plpgsql security definer set search_path = '' as $$
declare org uuid := private.current_org(); r public.reservations; paid numeric; rest numeric; share numeric; today date;
begin
  if org is null then raise exception 'No autorizado' using errcode = '42501'; end if;
  select * into r from public.reservations where id = p_reservation_id and organization_id = org for update;
  if not found or r.status = 'cancelled' then raise exception 'Reserva inexistente o cancelada'; end if;
  if p_count is null or p_count < 1 or p_count > 24 then raise exception 'Elegí entre 1 y 24 cuotas'; end if;
  select (now() at time zone timezone)::date into today from public.organizations where id = org;
  if p_first_due is null or p_first_due < today then raise exception 'El primer vencimiento no puede ser anterior a hoy'; end if;
  select coalesce(sum(amount),0) into paid from public.payments where reservation_id = r.id and voided_at is null;
  rest := r.total_price - paid;
  share := trunc(rest / p_count, 2);
  if share <= 0 then raise exception 'No hay saldo suficiente para armar esas cuotas'; end if;
  delete from public.installments where reservation_id = r.id;
  insert into public.installments (organization_id, reservation_id, number, due_date, amount, base_paid)
    select org, r.id, i, (p_first_due + make_interval(months => i - 1))::date,
           case when i = p_count then rest - share * (p_count - 1) else share end, paid
    from generate_series(1, p_count) i;
end $$;
revoke all on function public.set_payment_plan from public, anon, authenticated;
grant execute on function public.set_payment_plan to authenticated;

-- Estado de cada cuota según los pagos vigentes.
create view public.installment_status with (security_invoker = true) as
  select i.id, i.organization_id, i.reservation_id, i.number, i.due_date, i.amount,
    (select coalesce(sum(p.amount),0) from public.payments p where p.reservation_id = i.reservation_id and p.voided_at is null) - i.base_paid
      >= sum(i.amount) over (partition by i.reservation_id order by i.number) as paid,
    r.status as reservation_status, r.number as reservation_number
  from public.installments i join public.reservations r on r.id = i.reservation_id;
revoke all on public.installment_status from anon, authenticated;
grant select on public.installment_status to authenticated;
