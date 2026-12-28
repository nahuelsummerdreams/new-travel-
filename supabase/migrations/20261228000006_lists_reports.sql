-- Versiones definitivas de listados: las crea un socio y nadie las modifica.
grant insert on public.passenger_list_versions to authenticated;
create policy admin_insert on public.passenger_list_versions for insert to authenticated
  with check (organization_id = private.current_org() and private.is_admin());

create function private.stamp_list_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.trips where id = new.trip_id for update;
  new.version := coalesce((select max(version) from public.passenger_list_versions where trip_id = new.trip_id), 0) + 1;
  new.created_by := auth.uid();
  new.created_at := now();
  return new;
end $$;
create trigger stamp_list_version before insert on public.passenger_list_versions
  for each row execute function private.stamp_list_version();
create trigger audit after insert on public.passenger_list_versions for each row execute function private.audit();

create function public.report_summary(p_from date, p_to date, p_destination uuid default null, p_status public.trip_status default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare tz text; result jsonb;
begin
  if not private.is_admin() then raise exception 'Solo un socio puede ver los reportes' using errcode = '42501'; end if;
  select timezone into tz from public.organizations where id = private.current_org();
  with t as (
    select tr.*, d.name as destination from public.trips tr
    join public.packages p on p.id = tr.package_id join public.destinations d on d.id = p.destination_id
    where (p_destination is null or d.id = p_destination) and (p_status is null or tr.status = p_status)
  ), r as (
    select re.id, re.currency, re.status, to_char(re.reserved_at at time zone tz, 'YYYY-MM') as month, t.destination, b.total_price, b.balance
    from public.reservations re join t on t.id = re.trip_id join public.reservation_balances b on b.reservation_id = re.id
    where re.status <> 'cancelled' and (re.reserved_at at time zone tz)::date between p_from and p_to
  ), pay as (
    select py.amount, py.currency, to_char(py.paid_on, 'YYYY-MM') as month
    from public.payments py join public.reservations re on re.id = py.reservation_id join t on t.id = re.trip_id
    where py.voided_at is null and py.paid_on between p_from and p_to
  )
  select jsonb_build_object(
    'passengers_registered', (select count(*) from public.passengers where (created_at at time zone tz)::date between p_from and p_to),
    'reservations', (select count(*) from r),
    'money', coalesce((select jsonb_agg(x order by x.currency) from (
        select c.currency,
          coalesce((select sum(total_price) from r where r.currency = c.currency), 0)::text as sold,
          coalesce((select sum(amount) from pay where pay.currency = c.currency), 0)::text as collected,
          coalesce((select sum(balance) from r where r.currency = c.currency), 0)::text as pending
        from (select currency from r union select currency from pay) c) x), '[]'::jsonb),
    'monthly_reservations', coalesce((select jsonb_agg(x order by x.month) from (select month, count(*) as value from r group by month) x), '[]'::jsonb),
    'monthly_sales', coalesce((select jsonb_agg(x order by x.month) from (select currency, month, sum(total_price)::text as value from r group by currency, month) x), '[]'::jsonb),
    'monthly_collections', coalesce((select jsonb_agg(x order by x.month) from (select currency, month, sum(amount)::text as value from pay group by currency, month) x), '[]'::jsonb),
    'by_destination', coalesce((select jsonb_agg(x order by x.value desc, x.destination) from (
        select r.destination, count(*) as value from r join public.reservation_passengers rp on rp.reservation_id = r.id group by r.destination) x), '[]'::jsonb),
    'trips', coalesce((select jsonb_agg(x order by x.departure_date) from (
        select t.id, t.name, t.destination, t.departure_date, t.status, t.capacity, o.occupied
        from t join public.trip_occupancy o on o.trip_id = t.id where t.departure_date between p_from and p_to) x), '[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke all on function public.report_summary from public, anon, authenticated;
grant execute on function public.report_summary to authenticated;
