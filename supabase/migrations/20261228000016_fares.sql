-- Tarifas por salida (p. ej. tipo de habitación o coche cama). Recepción puede elegir una de la lista,
-- pero no inventar un precio: eso sigue siendo de los socios.
alter table public.trips add column fares jsonb not null default '[]' check (jsonb_typeof(fares) = 'array');
grant insert (fares), update (fares) on public.trips to authenticated;

create or replace function public.create_reservation(
  p_trip_id uuid, p_passenger_ids uuid[], p_holder_id uuid,
  p_total_price numeric default null, p_notes text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare org uuid := private.current_org(); t public.trips; ids uuid[]; used int; list_price numeric; rid uuid;
begin
  if org is null then raise exception 'No autorizado' using errcode = '42501'; end if;
  select array_agg(distinct x) into ids from unnest(p_passenger_ids) x;
  if ids is null or p_holder_id is null or not p_holder_id = any(ids) then
    raise exception 'El titular debe estar entre los pasajeros de la reserva';
  end if;
  select * into t from public.trips where id = p_trip_id and organization_id = org for update;
  if not found or t.status not in ('preparing','confirmed') then
    raise exception 'La salida no está disponible para reservas';
  end if;
  if (select count(*) from public.passengers
      where id = any(ids) and organization_id = org and archived_at is null) <> cardinality(ids) then
    raise exception 'Hay pasajeros inexistentes o archivados';
  end if;
  if exists (select 1 from public.reservation_passengers rp
             join public.reservations r on r.id = rp.reservation_id
             where r.trip_id = p_trip_id and r.status <> 'cancelled' and rp.passenger_id = any(ids)) then
    raise exception 'Un pasajero ya tiene reserva en esta salida';
  end if;
  select count(*) into used from public.reservation_passengers rp
    join public.reservations r on r.id = rp.reservation_id
    where r.trip_id = p_trip_id and r.status <> 'cancelled';
  if used + cardinality(ids) > t.capacity then raise exception 'No hay cupos suficientes'; end if;

  list_price := t.price_per_passenger * cardinality(ids);
  if p_total_price is not null and p_total_price <> list_price and not private.is_admin()
     and not exists (select 1 from jsonb_array_elements(t.fares) f where (f->>'price')::numeric * cardinality(ids) = p_total_price) then
    raise exception 'Solo un socio puede acordar un precio distinto al de lista' using errcode = '42501';
  end if;

  insert into public.reservations (organization_id, trip_id, holder_passenger_id, total_price, currency, notes)
    values (org, p_trip_id, p_holder_id, coalesce(p_total_price, list_price), t.currency, p_notes)
    returning id into rid;
  insert into public.reservation_passengers (organization_id, reservation_id, passenger_id)
    select org, rid, x from unnest(ids) x;
  return rid;
end $$;
