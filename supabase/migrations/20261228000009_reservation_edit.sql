-- Número correlativo de reserva por agencia.
alter table public.organizations add column reservation_counter bigint not null default 0;
alter table public.reservations add column number bigint;
with numbered as (
  select id, row_number() over (partition by organization_id order by reserved_at, id) as n from public.reservations
)
update public.reservations r set number = numbered.n from numbered where numbered.id = r.id;
update public.organizations o set reservation_counter = coalesce((select max(number) from public.reservations r where r.organization_id = o.id), 0);

create function private.number_reservation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.organizations set reservation_counter = reservation_counter + 1
    where id = new.organization_id returning reservation_counter into new.number;
  return new;
end $$;
create trigger number_reservation before insert on public.reservations
  for each row execute function private.number_reservation();
alter table public.reservations alter column number set not null;
alter table public.reservations add constraint reservations_number_key unique (organization_id, number);

-- Cambiar los pasajeros de una reserva sin cancelarla (los pagos se conservan). Solo socios.
create function public.set_reservation_passengers(
  p_reservation_id uuid, p_passenger_ids uuid[], p_holder_id uuid, p_total_price numeric default null
) returns void language plpgsql security definer set search_path = '' as $$
declare r public.reservations; t public.trips; ids uuid[]; old_ids uuid[]; used int; paid numeric; total numeric;
begin
  if not private.is_admin() then raise exception 'Solo un socio puede cambiar los pasajeros' using errcode = '42501'; end if;
  select * into r from public.reservations where id = p_reservation_id and organization_id = private.current_org();
  if not found or r.status = 'cancelled' then raise exception 'Reserva inexistente o cancelada'; end if;
  -- Mismo orden de bloqueo que create_reservation: primero la salida.
  select * into t from public.trips where id = r.trip_id for update;
  select * into r from public.reservations where id = r.id for update;
  select array_agg(distinct x) into ids from unnest(p_passenger_ids) x;
  if ids is null or p_holder_id is null or not p_holder_id = any(ids) then
    raise exception 'El titular debe estar entre los pasajeros de la reserva';
  end if;
  select array_agg(passenger_id) into old_ids from public.reservation_passengers where reservation_id = r.id;
  if (select count(*) from public.passengers where id = any(ids) and organization_id = r.organization_id
        and (archived_at is null or id = any(old_ids))) <> cardinality(ids) then
    raise exception 'Hay pasajeros inexistentes o archivados';
  end if;
  if exists (select 1 from public.reservation_passengers rp join public.reservations o on o.id = rp.reservation_id
             where o.trip_id = r.trip_id and o.id <> r.id and o.status <> 'cancelled' and rp.passenger_id = any(ids)) then
    raise exception 'Un pasajero ya tiene reserva en esta salida';
  end if;
  select count(*) into used from public.reservation_passengers rp join public.reservations o on o.id = rp.reservation_id
    where o.trip_id = r.trip_id and o.id <> r.id and o.status <> 'cancelled';
  if used + cardinality(ids) > t.capacity then raise exception 'No hay cupos suficientes'; end if;
  -- Si no se indica precio, se ajusta por la diferencia de pasajeros a precio de lista.
  total := coalesce(p_total_price, greatest(0, r.total_price + (cardinality(ids) - cardinality(old_ids)) * t.price_per_passenger));
  select coalesce(sum(amount), 0) into paid from public.payments where reservation_id = r.id and voided_at is null;
  if total < paid then raise exception 'El nuevo precio no puede ser menor a lo ya cobrado'; end if;

  delete from public.room_assignments where trip_id = r.trip_id and passenger_id = any(old_ids) and not passenger_id = any(ids);
  delete from public.reservation_passengers where reservation_id = r.id and not passenger_id = any(ids);
  insert into public.reservation_passengers (organization_id, reservation_id, passenger_id)
    select r.organization_id, r.id, x from unnest(ids) x where not x = any(old_ids);
  update public.reservations set holder_passenger_id = p_holder_id, total_price = total, updated_at = now() where id = r.id;
end $$;
revoke all on function public.set_reservation_passengers from public, anon, authenticated;
grant execute on function public.set_reservation_passengers to authenticated;
