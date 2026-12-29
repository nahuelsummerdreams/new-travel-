-- Inscribir en una sola operación: reserva de la salida y, si se indica, habitación compartida.
create function public.enroll_passengers(
  p_trip_id uuid, p_passenger_ids uuid[], p_holder_id uuid, p_room_capacity int default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare org uuid := private.current_org(); ids uuid[]; new_ids uuid[]; rid uuid; room uuid; rooms int; n int; label text; i int;
begin
  if org is null then raise exception 'No autorizado' using errcode = '42501'; end if;
  select array_agg(distinct x) into ids from unnest(p_passenger_ids) x;
  if ids is null or p_holder_id is null or not p_holder_id = any(ids) then
    raise exception 'El titular debe estar entre los pasajeros';
  end if;
  if p_room_capacity is not null then
    if p_room_capacity not between 1 and 4 then raise exception 'Tipo de habitación inválido'; end if;
    if cardinality(ids) > p_room_capacity then raise exception 'Son más pasajeros que las camas de esa habitación'; end if;
  end if;
  perform 1 from public.trips where id = p_trip_id and organization_id = org for update;
  if not found then raise exception 'Salida inexistente'; end if;

  -- Quien ya tiene reserva en esta salida la conserva; los demás entran juntos en una nueva.
  select array_agg(x) into new_ids from unnest(ids) x where not exists (
    select 1 from public.reservation_passengers rp join public.reservations r on r.id = rp.reservation_id
    where r.trip_id = p_trip_id and r.status <> 'cancelled' and rp.passenger_id = x);
  if new_ids is not null then
    rid := public.create_reservation(p_trip_id, new_ids, case when p_holder_id = any(new_ids) then p_holder_id else new_ids[1] end);
  else
    select r.id into rid from public.reservation_passengers rp join public.reservations r on r.id = rp.reservation_id
      where r.trip_id = p_trip_id and r.status <> 'cancelled' and rp.passenger_id = p_holder_id;
  end if;

  if p_room_capacity is not null then
    select count(distinct room_id) into rooms from public.room_assignments where trip_id = p_trip_id and passenger_id = any(ids);
    if rooms > 1 then raise exception 'Esos pasajeros ya están en habitaciones distintas: pedile a un socio que las reorganice'; end if;
    if rooms = 1 then
      select room_id into room from public.room_assignments where trip_id = p_trip_id and passenger_id = any(ids) limit 1;
      select capacity into n from public.rooms where id = room;
      if n <> p_room_capacity then raise exception 'Ese acompañante ya está en una habitación de otro tipo'; end if;
    else
      select count(*) into i from public.rooms where trip_id = p_trip_id;
      loop
        i := i + 1; label := 'R' || i;
        exit when not exists (select 1 from public.rooms where trip_id = p_trip_id and room_number = label);
      end loop;
      insert into public.rooms (organization_id, trip_id, room_number, capacity)
        values (org, p_trip_id, label, p_room_capacity) returning id into room;
    end if;
    insert into public.room_assignments (organization_id, trip_id, room_id, passenger_id)
      select org, p_trip_id, room, x from unnest(ids) x
      where not exists (select 1 from public.room_assignments a where a.trip_id = p_trip_id and a.passenger_id = x);
  end if;
  return rid;
end $$;
revoke all on function public.enroll_passengers from public, anon, authenticated;
grant execute on function public.enroll_passengers to authenticated;
