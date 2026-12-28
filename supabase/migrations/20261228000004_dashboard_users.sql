-- Indicadores calculados en la base (sin el límite de 1000 filas de la API).
create function public.dashboard_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'passengers', (select count(*) from public.passengers where archived_at is null),
    'active_trips', (select count(*) from public.trips where status in ('preparing','confirmed','in_progress')),
    'reservations', (select count(*) from public.reservations where status <> 'cancelled'),
    'confirmed_passengers', (select count(*) from public.reservation_passengers rp
        join public.reservations r on r.id = rp.reservation_id where r.status = 'confirmed'),
    'money', case when private.is_admin() then coalesce((
        select jsonb_agg(m order by m.currency) from (
          select currency, sum(total_price)::text as sold, sum(paid)::text as collected, sum(balance)::text as pending
          from public.reservation_balances where status <> 'cancelled' group by currency) m), '[]'::jsonb)
      end)
$$;

-- Vincula una cuenta recién creada con la agencia del socio que la da de alta.
create function public.add_team_member(p_user_id uuid, p_full_name text, p_role public.user_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Solo un socio puede crear usuarios' using errcode = '42501'; end if;
  insert into public.profiles (id, organization_id, full_name, email, role)
    select u.id, private.current_org(), p_full_name, u.email, p_role from auth.users u where u.id = p_user_id;
  if not found then raise exception 'La cuenta no existe'; end if;
end $$;

revoke all on function public.dashboard_stats, public.add_team_member from public, anon, authenticated;
grant execute on function public.dashboard_stats, public.add_team_member to authenticated;
