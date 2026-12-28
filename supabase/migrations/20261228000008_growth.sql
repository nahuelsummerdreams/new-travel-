-- Serie mensual de los últimos 24 meses (zona horaria de la agencia). Solo socios.
create function public.growth_series() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare tz text; first_month date; result jsonb;
begin
  if not private.is_admin() then raise exception 'Solo un socio puede ver el crecimiento' using errcode = '42501'; end if;
  select timezone into tz from public.organizations where id = private.current_org();
  first_month := (date_trunc('month', now() at time zone tz) - interval '23 months')::date;
  with months as (
    select to_char(first_month + make_interval(months => i), 'YYYY-MM') as month from generate_series(0, 23) i
  ), res as (
    select to_char(reserved_at at time zone tz, 'YYYY-MM') as month, currency, count(*) as n, sum(total_price) as total
    from public.reservations where status <> 'cancelled' group by 1, 2
  ), pay as (
    select to_char(paid_on, 'YYYY-MM') as month, currency, sum(amount) as total
    from public.payments where voided_at is null group by 1, 2
  ), people as (
    select to_char(created_at at time zone tz, 'YYYY-MM') as month, count(*) as n from public.passengers group by 1
  )
  select jsonb_agg(jsonb_build_object(
    'month', m.month,
    'reservations', coalesce((select sum(n) from res where res.month = m.month), 0),
    'passengers', coalesce((select n from people where people.month = m.month), 0),
    'sales_ars', coalesce((select total from res where res.month = m.month and currency = 'ARS'), 0),
    'sales_usd', coalesce((select total from res where res.month = m.month and currency = 'USD'), 0),
    'collected_ars', coalesce((select total from pay where pay.month = m.month and currency = 'ARS'), 0),
    'collected_usd', coalesce((select total from pay where pay.month = m.month and currency = 'USD'), 0)
  ) order by m.month) into result from months m;
  return result;
end $$;
revoke all on function public.growth_series from public, anon, authenticated;
grant execute on function public.growth_series to authenticated;
