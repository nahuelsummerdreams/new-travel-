-- Caja: movimientos que no son pagos de pasajeros (esos viven en payments y no se duplican). Solo socios.
create type public.cash_kind as enum ('income','expense','refund','adjustment_in','adjustment_out');
create table public.cash_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  kind public.cash_kind not null,
  concept text not null check (btrim(concept) <> ''),
  amount numeric(14,2) not null check (amount > 0),
  currency public.currency_code not null default 'ARS',
  method public.payment_method not null,
  moved_on date not null,
  reservation_id uuid,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid,
  void_reason text,
  foreign key (organization_id, reservation_id) references public.reservations (organization_id, id),
  check ((voided_at is null) = (void_reason is null)),
  check (kind <> 'refund' or reservation_id is not null)
);
create index cash_date_idx on public.cash_movements (organization_id, moved_on);
alter table public.cash_movements enable row level security;
revoke all on public.cash_movements from anon, authenticated;
grant select, insert on public.cash_movements to authenticated;
create policy admin_read on public.cash_movements for select to authenticated
  using (organization_id = private.current_org() and private.is_admin());
create policy admin_insert on public.cash_movements for insert to authenticated
  with check (organization_id = private.current_org() and private.is_admin() and voided_at is null);

-- Una devolución corresponde a una reserva cancelada y no puede superar lo que se le cobró.
create function private.check_cash() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r public.reservations; paid numeric; returned numeric;
begin
  new.created_by := auth.uid();
  new.created_at := now();
  if new.kind = 'refund' then
    select * into r from public.reservations where id = new.reservation_id and organization_id = new.organization_id for update;
    if not found or r.status <> 'cancelled' then raise exception 'Solo se devuelve dinero de reservas canceladas'; end if;
    select coalesce(sum(amount),0) into paid from public.payments where reservation_id = r.id and voided_at is null;
    select coalesce(sum(amount),0) into returned from public.cash_movements where reservation_id = r.id and kind = 'refund' and voided_at is null;
    if returned + new.amount > paid then raise exception 'La devolución supera lo cobrado'; end if;
    if new.currency <> r.currency then raise exception 'La devolución va en la moneda de la reserva'; end if;
  end if;
  return new;
end $$;
create trigger check_cash before insert on public.cash_movements for each row execute function private.check_cash();
create trigger guard_cash before update or delete on public.cash_movements for each row execute function private.guard_payment();
create trigger audit after insert or update on public.cash_movements for each row execute function private.audit();

create function public.void_cash_movement(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Solo un socio puede anular movimientos' using errcode = '42501'; end if;
  if coalesce(btrim(p_reason),'') = '' then raise exception 'Indicá el motivo de la anulación'; end if;
  update public.cash_movements set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
    where id = p_id and organization_id = private.current_org() and voided_at is null;
  if not found then raise exception 'Movimiento inexistente o ya anulado'; end if;
end $$;

-- Libro de caja: pagos de pasajeros + otros movimientos, con signo.
create view public.cash_book with (security_invoker = true) as
  select p.id, p.organization_id, 'payment' as source, 'payment' as kind, p.paid_on as moved_on, p.currency, p.method,
         p.amount, p.amount as signed, p.voided_at, p.void_reason, p.reservation_id,
         'Pago de reserva N.º ' || r.number as concept, p.created_by, p.created_at
  from public.payments p join public.reservations r on r.id = p.reservation_id
  union all
  select c.id, c.organization_id, 'cash', c.kind::text, c.moved_on, c.currency, c.method, c.amount,
         case when c.kind in ('expense','refund','adjustment_out') then -c.amount else c.amount end,
         c.voided_at, c.void_reason, c.reservation_id, c.concept, c.created_by, c.created_at
  from public.cash_movements c;
revoke all on public.cash_book from anon, authenticated;
grant select on public.cash_book to authenticated;

create function public.cash_totals(p_from date, p_to date) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Solo un socio puede ver la caja' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by x.currency) from (
    select currency,
      coalesce(sum(signed) filter (where signed > 0 and moved_on between p_from and p_to), 0)::text as inflow,
      coalesce(-sum(signed) filter (where signed < 0 and moved_on between p_from and p_to), 0)::text as outflow,
      coalesce(sum(signed) filter (where moved_on <= p_to), 0)::text as balance
    from public.cash_book where voided_at is null group by currency) x), '[]'::jsonb);
end $$;

-- Alertas calculadas en el momento: no hay nada que se desactualice.
create function public.alerts() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare tz text; today date; result jsonb;
begin
  select timezone into tz from public.organizations where id = private.current_org();
  today := (now() at time zone tz)::date;
  with soon as (
    select id, name, departure_date, transport from public.trips
    where departure_date between today and today + 30 and status in ('preparing','confirmed')
  ), items as (
    select 1 as rank, 'salida' as kind, 'Sale ' || name as title, to_char(departure_date, 'DD/MM') as detail, '/panel/salidas/' || id as href
      from soon where departure_date <= today + 7
    union all
    select 2, 'saldo', 'Saldo pendiente: reserva N.º ' || r.number, t.name || ' · sale ' || to_char(t.departure_date, 'DD/MM'), '/panel/reservas/' || r.id
      from public.reservations r join soon t on t.id = r.trip_id join public.reservation_balances b on b.reservation_id = r.id
      where r.status <> 'cancelled' and b.balance > 0
    union all
    select 3, 'pendiente', 'Reserva N.º ' || r.number || ' sin confirmar ni señar', t.name, '/panel/reservas/' || r.id
      from public.reservations r join public.trips t on t.id = r.trip_id
      where r.status = 'pending' and t.departure_date >= today
    union all
    select 4, 'documentos', 'Documentación incompleta', t.name || ': ' || count(*) || ' pasajeros', '/panel/documentacion?salida=' || t.id
      from soon t join public.reservations r on r.trip_id = t.id and r.status <> 'cancelled'
      join public.reservation_passengers rp on rp.reservation_id = r.id
      where not exists (select 1 from public.passenger_documents d where d.passenger_id = rp.passenger_id
          and d.status = 'complete' and (d.expires_on is null or d.expires_on >= today))
      group by t.id, t.name
    union all
    select 5, 'habitaciones', 'Pasajeros sin habitación', t.name || ': ' || count(*), '/panel/salidas/' || t.id || '/habitaciones'
      from soon t join public.reservations r on r.trip_id = t.id and r.status <> 'cancelled'
      join public.reservation_passengers rp on rp.reservation_id = r.id
      where not exists (select 1 from public.room_assignments a where a.trip_id = t.id and a.passenger_id = rp.passenger_id)
      group by t.id, t.name
    union all
    select 6, 'transporte', 'Salida sin transporte', name, '/panel/salidas/' || id from soon where coalesce(btrim(transport), '') = ''
    union all
    select 7, 'nueva', 'Nueva reserva N.º ' || r.number, t.name, '/panel/reservas/' || r.id
      from public.reservations r join public.trips t on t.id = r.trip_id where (r.reserved_at at time zone tz)::date = today
    union all
    select 8, 'pago', 'Pago registrado', 'Reserva N.º ' || r.number, '/panel/reservas/' || r.id
      from public.payments p join public.reservations r on r.id = p.reservation_id
      where p.voided_at is null and (p.created_at at time zone tz)::date = today
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'title', title, 'detail', detail, 'href', href) order by rank, title), '[]'::jsonb)
    into result from items;
  return result;
end $$;
revoke all on function public.void_cash_movement, public.cash_totals, public.alerts from public, anon, authenticated;
grant execute on function public.void_cash_movement, public.cash_totals, public.alerts to authenticated;
