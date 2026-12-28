-- NEW TRAVEL · permisos, reglas de negocio y auditoría
-- Regla: un usuario sin perfil activo no ve ni modifica nada.

create function private.current_org() returns uuid
language sql stable security definer set search_path = '' as $$
  select organization_id from public.profiles where id = auth.uid() and active
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active and role = 'admin')
$$;

revoke all on schema private from public;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.current_org(), private.is_admin() to authenticated;

-- Se parte de cero: se quitan los permisos por defecto y se otorga solo lo necesario.
revoke all on all tables in schema public from anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['organizations','profiles','passengers','destinations','packages','trips',
    'trip_itinerary','reservations','reservation_passengers','payments','rooms','room_assignments',
    'passenger_documents','passenger_list_versions','website_content','users_activity']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;

  -- Catálogo y planificación: todo el equipo lee, solo socios escriben.
  foreach t in array array['destinations','packages','trips','trip_itinerary','website_content']
  loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy team_read on public.%I for select to authenticated using (organization_id = private.current_org())', t);
    execute format('create policy admin_write on public.%I for all to authenticated using (organization_id = private.current_org() and private.is_admin()) with check (organization_id = private.current_org() and private.is_admin())', t);
  end loop;

  foreach t in array array['passengers','reservations','reservation_passengers','payments','rooms',
    'room_assignments','passenger_documents','passenger_list_versions']
  loop
    execute format('create policy team_read on public.%I for select to authenticated using (organization_id = private.current_org())', t);
  end loop;
end $$;

create policy own_org on public.organizations for select to authenticated using (id = private.current_org());
grant update (name, whatsapp_number) on public.organizations to authenticated;
create policy admin_update on public.organizations for update to authenticated
  using (id = private.current_org() and private.is_admin())
  with check (id = private.current_org() and private.is_admin());

-- Perfiles: cada uno ve el suyo; los socios ven y administran los de su agencia.
-- Las altas se hacen solo desde el servidor (service role) o por SQL.
create policy profile_read on public.profiles for select to authenticated
  using (id = auth.uid() or (organization_id = private.current_org() and private.is_admin()));
grant update (full_name, role, active) on public.profiles to authenticated;
create policy profile_admin_update on public.profiles for update to authenticated
  using (organization_id = private.current_org() and private.is_admin() and id <> auth.uid())
  with check (organization_id = private.current_org() and private.is_admin());

grant insert, update, delete on public.passengers to authenticated;
create policy team_insert on public.passengers for insert to authenticated
  with check (organization_id = private.current_org() and archived_at is null);
create policy team_update on public.passengers for update to authenticated
  using (organization_id = private.current_org()) with check (organization_id = private.current_org());
create policy admin_delete on public.passengers for delete to authenticated
  using (organization_id = private.current_org() and private.is_admin());

create policy admin_activity on public.users_activity for select to authenticated
  using (organization_id = private.current_org() and private.is_admin());

-- Habitaciones y documentos
grant insert, update, delete on public.rooms, public.room_assignments, public.passenger_documents to authenticated;
do $$
declare t text;
begin
  foreach t in array array['rooms','room_assignments','passenger_documents']
  loop
    execute format('create policy admin_write on public.%I for all to authenticated using (organization_id = private.current_org() and private.is_admin()) with check (organization_id = private.current_org() and private.is_admin())', t);
  end loop;
end $$;

-- ---------- Reglas de integridad ----------
create function private.guard_passenger() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.organization_id <> old.organization_id then
    raise exception 'No se puede cambiar la agencia de un registro';
  end if;
  if auth.uid() is not null and not private.is_admin() and
     (new.first_name, new.last_name, new.dni, new.archived_at, new.created_by, new.created_at)
     is distinct from (old.first_name, old.last_name, old.dni, old.archived_at, old.created_by, old.created_at) then
    raise exception 'Solo un socio puede modificar nombre, apellido o DNI, o archivar un pasajero'
      using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_passenger before update on public.passengers
  for each row execute function private.guard_passenger();

create function private.normalize_passenger() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.dni := upper(regexp_replace(new.dni, '[^A-Za-z0-9]', '', 'g'));
  new.first_name := btrim(new.first_name);
  new.last_name := btrim(new.last_name);
  return new;
end $$;
create trigger normalize_passenger before insert or update on public.passengers
  for each row execute function private.normalize_passenger();

create function private.check_room() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cap int; used int;
begin
  select capacity into cap from public.rooms where id = new.room_id for update;
  select count(*) into used from public.room_assignments
    where room_id = new.room_id and passenger_id <> new.passenger_id;
  if used >= cap then raise exception 'La habitación está completa'; end if;
  if not exists (
    select 1 from public.reservation_passengers rp
    join public.reservations r on r.id = rp.reservation_id
    where rp.passenger_id = new.passenger_id and r.trip_id = new.trip_id and r.status <> 'cancelled'
  ) then raise exception 'El pasajero no tiene una reserva activa en esta salida'; end if;
  return new;
end $$;
create trigger check_room before insert or update on public.room_assignments
  for each row execute function private.check_room();

create function private.check_room_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.room_assignments where room_id = new.id) > new.capacity then
    raise exception 'La habitación tiene más pasajeros asignados que la nueva capacidad';
  end if;
  return new;
end $$;
create trigger check_room_capacity before update of capacity on public.rooms
  for each row execute function private.check_room_capacity();

-- Los movimientos financieros no se editan ni se borran: solo se anulan.
create function private.guard_payment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then raise exception 'Los pagos no se eliminan: se anulan'; end if;
  if old.voided_at is not null
     or (to_jsonb(new) - 'voided_at' - 'voided_by' - 'void_reason')
        <> (to_jsonb(old) - 'voided_at' - 'voided_by' - 'void_reason') then
    raise exception 'Un pago registrado no se puede modificar';
  end if;
  return new;
end $$;
create trigger guard_payment before update or delete on public.payments
  for each row execute function private.guard_payment();

-- ---------- Operaciones (única vía de escritura para reservas y pagos) ----------
create function public.create_reservation(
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
  if p_total_price is not null and p_total_price <> list_price and not private.is_admin() then
    raise exception 'Solo un socio puede acordar un precio distinto al de lista' using errcode = '42501';
  end if;

  insert into public.reservations (organization_id, trip_id, holder_passenger_id, total_price, currency, notes)
    values (org, p_trip_id, p_holder_id, coalesce(p_total_price, list_price), t.currency, p_notes)
    returning id into rid;
  insert into public.reservation_passengers (organization_id, reservation_id, passenger_id)
    select org, rid, x from unnest(ids) x;
  return rid;
end $$;

create function public.register_payment(
  p_reservation_id uuid, p_amount numeric, p_method public.payment_method,
  p_kind public.payment_kind default 'installment', p_paid_on date default null, p_notes text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare org uuid := private.current_org(); r public.reservations; paid numeric; n bigint; pid uuid; today date;
begin
  if org is null then raise exception 'No autorizado' using errcode = '42501'; end if;
  select * into r from public.reservations where id = p_reservation_id and organization_id = org for update;
  if not found or r.status = 'cancelled' then raise exception 'Reserva inexistente o cancelada'; end if;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
    raise exception 'Importe inválido';
  end if;
  select coalesce(sum(amount),0) into paid from public.payments
    where reservation_id = r.id and voided_at is null;
  if paid + p_amount > r.total_price then raise exception 'El pago supera el saldo pendiente'; end if;
  update public.organizations set receipt_counter = receipt_counter + 1 where id = org
    returning receipt_counter, (now() at time zone timezone)::date into n, today;
  if p_paid_on > today then raise exception 'La fecha del pago no puede ser futura'; end if;
  insert into public.payments (organization_id, reservation_id, amount, currency, kind, method, paid_on, notes, receipt_number)
    values (org, r.id, p_amount, r.currency, p_kind, p_method, coalesce(p_paid_on, today), p_notes, n)
    returning id into pid;
  if r.status = 'pending' then update public.reservations set status = 'reserved', updated_at = now() where id = r.id; end if;
  return pid;
end $$;

create function public.void_payment(p_payment_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Solo un socio puede anular pagos' using errcode = '42501'; end if;
  if coalesce(btrim(p_reason),'') = '' then raise exception 'Indicá el motivo de la anulación'; end if;
  update public.payments set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
    where id = p_payment_id and organization_id = private.current_org() and voided_at is null;
  if not found then raise exception 'Pago inexistente o ya anulado'; end if;
end $$;

create function public.update_reservation(
  p_reservation_id uuid, p_status public.reservation_status default null, p_total_price numeric default null
) returns void language plpgsql security definer set search_path = '' as $$
declare r public.reservations; paid numeric; new_status public.reservation_status;
begin
  if not private.is_admin() then raise exception 'Solo un socio puede modificar reservas' using errcode = '42501'; end if;
  select * into r from public.reservations
    where id = p_reservation_id and organization_id = private.current_org() for update;
  if not found then raise exception 'Reserva inexistente'; end if;
  new_status := coalesce(p_status, r.status);
  if r.status = 'cancelled' and new_status <> 'cancelled' then
    raise exception 'Una reserva cancelada no se reactiva: creá una nueva';
  end if;
  select coalesce(sum(amount),0) into paid from public.payments where reservation_id = r.id and voided_at is null;
  if p_total_price < paid then raise exception 'El precio no puede ser menor a lo ya cobrado'; end if;
  update public.reservations set status = new_status,
    total_price = coalesce(p_total_price, total_price), updated_at = now() where id = r.id;
  if new_status = 'cancelled' then
    delete from public.room_assignments ra using public.reservation_passengers rp
      where rp.reservation_id = r.id and ra.passenger_id = rp.passenger_id and ra.trip_id = r.trip_id;
  end if;
end $$;

-- ---------- Vistas (respetan RLS del usuario) ----------
create view public.reservation_balances with (security_invoker = true) as
  select r.id as reservation_id, r.organization_id, r.trip_id, r.currency, r.status, r.total_price,
         coalesce(sum(p.amount) filter (where p.voided_at is null), 0)::numeric(14,2) as paid,
         (r.total_price - coalesce(sum(p.amount) filter (where p.voided_at is null), 0))::numeric(14,2) as balance
  from public.reservations r left join public.payments p on p.reservation_id = r.id
  group by r.id;

create view public.trip_occupancy with (security_invoker = true) as
  select t.id as trip_id, t.organization_id, t.capacity,
         count(rp.passenger_id)::int as occupied,
         (t.capacity - count(rp.passenger_id))::int as available
  from public.trips t
  left join public.reservations r on r.trip_id = t.id and r.status <> 'cancelled'
  left join public.reservation_passengers rp on rp.reservation_id = r.id
  group by t.id;

revoke all on public.reservation_balances, public.trip_occupancy from anon, authenticated;
grant select on public.reservation_balances, public.trip_occupancy to authenticated;

-- La capacidad de una salida no puede quedar por debajo de los cupos ocupados.
create function private.check_trip_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.capacity < (select count(*) from public.reservation_passengers rp
       join public.reservations r on r.id = rp.reservation_id
       where r.trip_id = new.id and r.status <> 'cancelled') then
    raise exception 'La capacidad es menor a los cupos ya ocupados';
  end if;
  return new;
end $$;
create trigger check_trip_capacity before update of capacity on public.trips
  for each row execute function private.check_trip_capacity();

-- ---------- Web pública: solo columnas comerciales, nunca tablas ----------
create function public.public_packages(p_org_slug text)
returns table (id uuid, name text, destination text, description text, photo_paths text[], transport text,
  hotel text, meal_plan text, included text[], excluded text[], duration_days int,
  reference_price numeric, currency public.currency_code, terms text, featured boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, d.name, p.description, p.photo_paths, p.transport, p.hotel, p.meal_plan,
         p.included, p.excluded, p.duration_days, p.reference_price, p.currency, p.terms, p.featured
  from public.packages p
  join public.organizations o on o.id = p.organization_id
  join public.destinations d on d.id = p.destination_id
  where o.slug = p_org_slug and p.published and p.status = 'active'
$$;

create function public.public_trips(p_org_slug text)
returns table (id uuid, package_id uuid, name text, departure_date date, return_date date, hotel text,
  transport text, price_per_passenger numeric, currency public.currency_code, sold_out boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.package_id, t.name, t.departure_date, t.return_date, t.hotel, t.transport,
         t.price_per_passenger, t.currency,
         (select count(*) from public.reservation_passengers rp
            join public.reservations r on r.id = rp.reservation_id
            where r.trip_id = t.id and r.status <> 'cancelled') >= t.capacity
  from public.trips t
  join public.organizations o on o.id = t.organization_id
  join public.packages p on p.id = t.package_id
  where o.slug = p_org_slug and t.published and p.published and p.status = 'active'
    and t.status in ('preparing','confirmed')
    and t.departure_date >= (now() at time zone o.timezone)::date
$$;

revoke all on function public.create_reservation, public.register_payment, public.void_payment,
  public.update_reservation, public.public_packages, public.public_trips from public, anon, authenticated;
grant execute on function public.create_reservation, public.register_payment, public.void_payment,
  public.update_reservation to authenticated;
grant execute on function public.public_packages, public.public_trips to anon, authenticated;

-- ---------- Auditoría ----------
create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb; row_data jsonb;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  row_data := coalesce(n, o);
  insert into public.users_activity (organization_id, user_id, action, table_name, record_id, old_values, new_values)
  values ((row_data->>'organization_id')::uuid, auth.uid(), lower(tg_op), tg_table_name,
          coalesce(row_data->>'id', row_data->>'reservation_id', row_data->>'passenger_id'), o, n);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','passengers','packages','trips','trip_itinerary','reservations',
    'reservation_passengers','payments','rooms','room_assignments','passenger_documents']
  loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function private.audit()', t);
  end loop;
end $$;

insert into public.organizations (name, slug) values ('New Travel', 'new-travel');
