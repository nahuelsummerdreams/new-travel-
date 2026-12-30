-- DEMO: agencia aparte con datos inventados. Se puede volver a ejecutar para reiniciarla.
-- Solo toca la agencia "demo". Sus dos usuarios se crean una sola vez y no se borran acá.
begin;
set local session_replication_role = replica; -- sin disparadores: los datos se arman completos y coherentes

insert into public.organizations (id, name, slug) values ('d0000000-0000-4000-8000-000000000000', 'New Travel (demo)', 'demo')
  on conflict (slug) do nothing;

do $$
declare
  org uuid := 'd0000000-0000-4000-8000-000000000000';
  boss uuid := 'd0000000-0000-4000-8000-000000000001';
  rec uuid := 'd0000000-0000-4000-8000-000000000002';
  today date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  t text;
  firsts text[] := array['Ana','Bruno','Carla','Diego','Elena','Facundo','Gimena','Hugo','Irina','Joaquín','Karina','Lucas','Marina','Nicolás','Olivia','Pablo','Rocío','Santiago','Tamara','Valentín','Agustina','Martín','Julieta','Franco'];
  lasts text[] := array['Ferreyra','Ibáñez','Luna','Paz','Ríos','Sosa','Torres','Vega','Moreno','Castro','Medina','Herrera','Aguirre','Molina','Silva','Rojas','Núñez','Cabrera','Campos','Ortiz','Peralta','Figueroa','Godoy','Ledesma','Ponce','Correa','Maldonado','Arias','Bustos'];
  plan record; r int := 0; i int; k int; p int; trip uuid; res uuid; dep date; booked date; price numeric; total numeric; pax uuid; holder uuid; room uuid; st public.trip_status;
begin
  foreach t in array array['leads','installments','cash_movements','passenger_documents','room_assignments','rooms','payments','reservation_passengers',
      'reservations','passenger_list_versions','trip_itinerary','trips','packages','destinations','passengers','users_activity'] loop
    execute format('delete from public.%I where organization_id = $1', t) using org;
  end loop;

  insert into public.destinations (id, organization_id, name, country)
  select md5('dest' || n)::uuid, org, name, country from (values (1,'Florianópolis','Brasil'),(2,'Camboriú','Brasil'),(3,'Bariloche','Argentina'),(4,'Carlos Paz','Argentina')) d(n, name, country);
  insert into public.packages (id, organization_id, destination_id, name, description, photo_paths, transport, hotel, meal_plan, included, excluded, duration_days, reference_price, status)
  select md5('pack' || n)::uuid, org, md5('dest' || n)::uuid, name, 'Paquete de demostración.', array[photo], 'Micro semicama', hotel, 'Media pensión',
         array['Traslados','Alojamiento','Coordinación'], array['Excursiones opcionales'], 8, base, 'active'
  from (values (1,'Florianópolis en grupo','/hero.jpg','Hotel Praia (demo)',890000),(2,'Camboriú en grupo','/destinos/camboriu.jpg','Hotel Atlántico (demo)',820000),
               (3,'Bariloche en grupo','/destinos/bariloche.jpg','Hostería del Lago (demo)',940000),(4,'Carlos Paz en grupo','/destinos/carlos-paz.jpg','Hotel Sierras (demo)',560000)) x(n, name, photo, hotel, base);

  -- (número, paquete, días respecto de hoy, reservas)
  for plan in select * from (values (1,3,-335,3),(2,2,-300,3),(3,4,-270,4),(4,3,-240,4),(5,1,-205,5),(6,2,-170,5),(7,3,-140,6),(8,4,-105,7),
      (9,1,-75,7),(10,2,-45,8),(11,3,-20,9),(12,1,-3,9),(13,2,5,9),(14,1,14,8),(15,3,24,7),(16,4,38,5),(17,1,52,3)) v(n, pack, off, qty) loop
    trip := md5('trip' || plan.n)::uuid;
    dep := today + plan.off;
    select reference_price + plan.n * 6000 into price from public.packages where id = md5('pack' || plan.pack)::uuid;
    st := case when dep + 7 < today then 'finished' when dep <= today then 'in_progress' when dep <= today + 20 then 'confirmed' else 'preparing' end;
    insert into public.trips (id, organization_id, package_id, name, departure_date, return_date, departure_time, return_time, meeting_point, transport, hotel, capacity, price_per_passenger, status, coordinator)
    select trip, org, id, name, dep, dep + 7, '21:00', '08:00', 'Terminal (demo)', 'Micro semicama', hotel, 40, price, st, 'Martín (demo)' from public.packages where id = md5('pack' || plan.pack)::uuid;
    if dep + 7 >= today then
      insert into public.trip_itinerary (organization_id, trip_id, activity_date, activity_time, title, location)
      select org, trip, dep + d, h::time, title, place from (values (0,'21:00','Salida del micro','Terminal'),(1,'18:00','Llegada y check-in','Hotel'),(3,'10:00','Paseo opcional','Punto de encuentro'),(6,null,'Día libre',null)) a(d, h, title, place);
    end if;

    for i in 1..plan.qty loop
      r := r + 1;
      res := md5('res' || r)::uuid;
      booked := least(dep - 40 + (r * 7) % 25, today - (r * 3) % 40);
      if plan.n = 15 and i <= 2 then booked := today; end if;
      total := price * 2;
      for k in 1..2 loop
        p := (r - 1) * 2 + k;
        pax := md5('pax' || p)::uuid;
        if k = 1 then holder := pax; end if;
        insert into public.passengers (id, organization_id, first_name, last_name, dni, birth_date, phone, city, emergency_contact_name, created_by, created_at)
        values (pax, org, firsts[1 + (p * 5) % 24], lasts[1 + (r * 11) % 29], (90000000 + p)::text, date '1970-01-01' + (p * 211) % 12000,
                '11 0000 ' || lpad(p::text, 4, '0'), 'Buenos Aires', 'Contacto de demo', rec, booked + time '11:00');
        if p % 6 <> 0 then
          insert into public.passenger_documents (organization_id, passenger_id, doc_type, status, expires_on, uploaded_by) values (org, pax, 'dni', 'complete', today + 700, rec);
        end if;
      end loop;
      insert into public.reservations (id, organization_id, trip_id, holder_passenger_id, total_price, currency, status, reserved_at, created_by, number)
      values (res, org, trip, holder, total, 'ARS', (case when st = 'finished' then 'finished' else 'reserved' end)::public.reservation_status,
              case when booked = today then now() else booked + time '11:00' end, rec, r);
      insert into public.reservation_passengers (organization_id, reservation_id, passenger_id)
        select org, res, md5('pax' || ((r - 1) * 2 + g))::uuid from generate_series(1, 2) g;

      insert into public.payments (organization_id, reservation_id, amount, currency, kind, method, paid_on, receipt_number, created_by, created_at)
      values (org, res, round(total * 0.3), 'ARS', 'deposit', (array['cash','transfer','card'])[1 + r % 3]::public.payment_method, booked, r * 2 - 1, rec,
              case when booked = today then now() else booked + time '11:05' end);
      if st in ('finished','in_progress') or r % 3 = 0 then
        insert into public.payments (organization_id, reservation_id, amount, currency, kind, method, paid_on, receipt_number, created_by, created_at)
        values (org, res, total - round(total * 0.3), 'ARS', 'installment', 'transfer', least(booked + 20, today - 1), r * 2, rec, least(booked + 20, today - 1) + time '16:00');
      elsif r % 3 = 1 then
        insert into public.installments (organization_id, reservation_id, number, due_date, amount, base_paid, created_by)
        select org, res, g, today + 5 + (g - 1) * 30, case when g = 3 then total - round(total * 0.3) - 2 * trunc((total - round(total * 0.3)) / 3, 2)
               else trunc((total - round(total * 0.3)) / 3, 2) end, round(total * 0.3), rec from generate_series(1, 3) g;
      end if;

      if dep + 7 >= today and i < plan.qty then
        room := md5('room' || r)::uuid;
        insert into public.rooms (id, organization_id, trip_id, room_number, capacity) values (room, org, trip, 'R' || i, 2);
        insert into public.room_assignments (organization_id, trip_id, room_id, passenger_id)
          select org, trip, room, md5('pax' || ((r - 1) * 2 + g))::uuid from generate_series(1, 2) g;
      end if;
    end loop;
  end loop;

  insert into public.cash_movements (organization_id, kind, concept, amount, method, moved_on, created_by)
  select org, 'expense', 'Transporte y hotelería (demo)', round(sum(amount) * 0.55), 'transfer', least(max(paid_on), today), boss
  from public.payments where organization_id = org group by date_trunc('month', paid_on);

  insert into public.leads (organization_id, name, phone, interest, notes, follow_up_on, created_by) values
    (org, 'Sofía Ramos', '11 0000 9001', 'Bariloche en grupo', 'Viajan 3', today, rec),
    (org, 'Germán Ledo', '11 0000 9002', 'Camboriú, febrero', 'Pidió cuotas', today + 3, rec),
    (org, 'Familia Quiroga', '11 0000 9003', 'Carlos Paz', 'Habitación cuádruple', today + 7, rec),
    (org, 'Lorena Vidal', '11 0000 9004', 'Florianópolis', null, null, rec);

  update public.organizations set reservation_counter = r, receipt_counter = r * 2 where id = org;
end $$;
commit;
