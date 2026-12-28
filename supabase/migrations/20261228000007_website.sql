alter table public.packages add column is_offer boolean not null default false;

drop function public.public_packages(text);
create function public.public_packages(p_org_slug text)
returns table (id uuid, name text, destination text, description text, photo_paths text[], transport text,
  hotel text, meal_plan text, included text[], excluded text[], duration_days int,
  reference_price numeric, currency public.currency_code, terms text, featured boolean, is_offer boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, d.name, p.description, p.photo_paths, p.transport, p.hotel, p.meal_plan,
         p.included, p.excluded, p.duration_days, p.reference_price, p.currency, p.terms, p.featured, p.is_offer
  from public.packages p
  join public.organizations o on o.id = p.organization_id
  join public.destinations d on d.id = p.destination_id
  where o.slug = p_org_slug and p.published and p.status = 'active'
  order by p.featured desc, d.name, p.name
$$;

drop function public.public_trips(text);
create function public.public_trips(p_org_slug text)
returns table (id uuid, package_id uuid, name text, departure_date date, return_date date, hotel text,
  transport text, price_per_passenger numeric, currency public.currency_code, sold_out boolean, few_left boolean, confirmed boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.package_id, t.name, t.departure_date, t.return_date, t.hotel, t.transport,
         t.price_per_passenger, t.currency, o2.used >= t.capacity,
         o2.used < t.capacity and t.capacity - o2.used <= 5, t.status = 'confirmed'
  from public.trips t
  join public.organizations o on o.id = t.organization_id
  join public.packages p on p.id = t.package_id
  cross join lateral (select count(*) as used from public.reservation_passengers rp
    join public.reservations r on r.id = rp.reservation_id where r.trip_id = t.id and r.status <> 'cancelled') o2
  where o.slug = p_org_slug and t.published and p.published and p.status = 'active'
    and t.status in ('preparing','confirmed')
    and t.departure_date >= (now() at time zone o.timezone)::date
  order by t.departure_date
$$;

-- Datos del sitio: solo lo que la agencia decide mostrar.
create function public.public_site(p_org_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', o.name, 'whatsapp', o.whatsapp_number, 'content',
    coalesce((select w.content from public.website_content w where w.organization_id = o.id and w.key = 'site'), '{}'::jsonb))
  from public.organizations o where o.slug = p_org_slug
$$;

revoke all on function public.public_packages, public.public_trips, public.public_site from public, anon, authenticated;
grant execute on function public.public_packages, public.public_trips, public.public_site to anon, authenticated;

-- Fotos comerciales: lectura pública, escritura solo de socios de la agencia.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('package-photos', 'package-photos', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "fotos: socios ven" on storage.objects for select to authenticated
  using (bucket_id = 'package-photos' and (storage.foldername(name))[1] = private.current_org()::text and private.is_admin());
create policy "fotos: socios suben" on storage.objects for insert to authenticated
  with check (bucket_id = 'package-photos' and (storage.foldername(name))[1] = private.current_org()::text and private.is_admin());
create policy "fotos: socios eliminan" on storage.objects for delete to authenticated
  using (bucket_id = 'package-photos' and (storage.foldername(name))[1] = private.current_org()::text and private.is_admin());
