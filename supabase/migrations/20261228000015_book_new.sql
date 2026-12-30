-- Reserva con pasajeros nuevos: se cargan las personas y la reserva en una sola operación (todo o nada).
create function public.book_with_new_passengers(
  p_trip_id uuid, p_new jsonb, p_existing uuid[] default '{}', p_holder uuid default null,
  p_total_price numeric default null, p_notes text default null
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare org uuid := private.current_org(); person record; ids uuid[] := coalesce(p_existing, '{}'); first_new uuid; pid uuid; found_name text;
begin
  if org is null then raise exception 'No autorizado' using errcode = '42501'; end if;
  if jsonb_array_length(coalesce(p_new, '[]'::jsonb)) > 60 then raise exception 'Son demasiados pasajeros para una sola reserva'; end if;
  for person in select * from jsonb_to_recordset(coalesce(p_new, '[]'::jsonb)) as x(first_name text, last_name text, dni text, birth_date date) loop
    select last_name || ', ' || first_name into found_name from public.passengers where organization_id = org and dni = person.dni;
    if found then
      raise exception 'El DNI % ya está cargado (%). Buscalo y agregalo desde "Pasajeros ya cargados".', person.dni, found_name;
    end if;
    insert into public.passengers (organization_id, first_name, last_name, dni, birth_date)
      values (org, person.first_name, person.last_name, person.dni, person.birth_date) returning id into pid;
    first_new := coalesce(first_new, pid);
    ids := ids || pid;
  end loop;
  return public.create_reservation(p_trip_id, ids, coalesce(p_holder, first_new), p_total_price, p_notes);
end $$;
revoke all on function public.book_with_new_passengers from public, anon, authenticated;
grant execute on function public.book_with_new_passengers to authenticated;
