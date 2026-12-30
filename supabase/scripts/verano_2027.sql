-- Temporada verano 2027 de New Travel, según los flyers de la agencia. Se puede ejecutar más de una vez sin duplicar.
-- El precio de cada salida incluye los gastos de reserva. El cupo (60) es provisorio: ajustarlo en cada salida.
do $$
declare org uuid; dest uuid; pack uuid;
begin
  select id into org from public.organizations where slug = 'new-travel';
  update public.packages set name = 'Camboriú · Verano 2027' where organization_id = org and name = 'Camboriú en grupo' and not exists (select 1 from public.packages where organization_id = org and name = 'Camboriú · Verano 2027');
  update public.packages set name = 'Carlos Paz · Verano 2027' where organization_id = org and name = 'Carlos Paz en grupo' and not exists (select 1 from public.packages where organization_id = org and name = 'Carlos Paz · Verano 2027');
  update public.packages set name = 'Florianópolis · Carnaval' where organization_id = org and name = 'Florianópolis en grupo' and not exists (select 1 from public.packages where organization_id = org and name = 'Florianópolis · Carnaval');

  select id into dest from public.destinations where organization_id = org and name = 'Mar del Plata' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Mar del Plata', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Mar del Plata · Fin de Año' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Mar del Plata · Fin de Año') returning id into pack; end if;
  update public.packages set description = 'Recibí el 2027 frente al mar.', photo_paths = array['/flyers/mar-del-plata-fin-de-anio.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Le Mirage', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel Le Mirage','Desayuno']::text[], excluded = array[]::text[], duration_days = 4, reference_price = 245000, currency = 'ARS', terms = 'Valor del viaje: $230.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Le Mirage', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2026-12-31'::date, 4, 245000, 'Mar del Plata Fin de Año')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Mar del Plata' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Mar del Plata', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Mar del Plata · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Mar del Plata · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Cuatro días de playa, con salidas cada tres días.', photo_paths = array['/flyers/mar-del-plata-verano.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Le Mirage', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel Le Mirage','Desayuno']::text[], excluded = array[]::text[], duration_days = 4, reference_price = 250000, currency = 'ARS', terms = 'Valor del viaje: $235.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Le Mirage', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-04'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-07'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-10'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-13'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-16'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-19'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-22'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-25'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-28'::date, 4, 250000, 'Mar del Plata'),
      ('2027-01-31'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-03'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-09'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-12'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-15'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-18'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-21'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-24'::date, 4, 250000, 'Mar del Plata'),
      ('2027-02-27'::date, 4, 250000, 'Mar del Plata')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Carlos Paz' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Carlos Paz', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Carlos Paz · Fin de Año' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Carlos Paz · Fin de Año') returning id into pack; end if;
  update public.packages set description = 'Fin de año en las sierras, con cena y brindis incluidos.', photo_paths = array['/flyers/carlos-paz-fin-de-anio.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Palmas del Lago', meal_plan = nullif('Media pensión', ''),
    included = array['Bus semi cama','Hotel Palmas del Lago','Media pensión','Cena y brindis de fin de año']::text[], excluded = array[]::text[], duration_days = 5, reference_price = 314990, currency = 'ARS', terms = 'Valor del viaje: $299.990 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Palmas del Lago', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2026-12-30'::date, 5, 314990, 'Carlos Paz Fin de Año')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Carlos Paz' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Carlos Paz', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Carlos Paz · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Carlos Paz · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Sierras y lago con media pensión.', photo_paths = array['/flyers/carlos-paz-verano.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Palmas del Lago', meal_plan = nullif('Media pensión', ''),
    included = array['Bus semi cama','Hotel Palmas del Lago','Media pensión']::text[], excluded = array[]::text[], duration_days = 5, reference_price = 314990, currency = 'ARS', terms = 'Valor del viaje: $299.990 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Palmas del Lago', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-25'::date, 5, 314990, 'Carlos Paz'),
      ('2027-02-11'::date, 5, 314990, 'Carlos Paz')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Cataratas del Iguazú' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Cataratas del Iguazú', 'Brasil') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Cataratas del Iguazú' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Cataratas del Iguazú') returning id into pack; end if;
  update public.packages set description = 'Las cataratas, las ruinas de San Ignacio y las Minas de Wanda en un solo viaje.', photo_paths = array['/flyers/cataratas.jpg']::text[], transport = 'Bus mix', hotel = 'Hotel Alibertti', meal_plan = nullif('Desayuno', ''),
    included = array['Bus mix','Hotel Alibertti','Desayuno','Minas de Wanda','Ruinas de San Ignacio','Cataratas (lado Brasil)']::text[], excluded = array[]::text[], duration_days = 6, reference_price = 385000, currency = 'ARS', terms = 'Valor del viaje: $370.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen. Coche cama: adicional de $30.000.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus mix', 'Hotel Alibertti', 60, v.price, 'ARS', 'preparing', true, '[{"label": "Bus mix", "price": 385000}, {"label": "Bus coche cama", "price": 415000}]'::jsonb
    from (values
      ('2027-02-15'::date, 6, 385000, 'Cataratas del Iguazú')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Federación' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Federación', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Federación · Termas' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Federación · Termas') returning id into pack; end if;
  update public.packages set description = 'Una escapada de termas para descansar.', photo_paths = array['/flyers/federacion.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Federasol', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel Federasol','Desayuno']::text[], excluded = array[]::text[], duration_days = 3, reference_price = 190000, currency = 'ARS', terms = 'Valor del viaje: $175.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Federasol', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-15'::date, 3, 190000, 'Federación Termas'),
      ('2027-01-29'::date, 3, 190000, 'Federación Termas'),
      ('2027-02-12'::date, 3, 190000, 'Federación Termas')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'San Rafael' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'San Rafael', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'San Rafael · Mendoza' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'San Rafael · Mendoza') returning id into pack; end if;
  update public.packages set description = 'Cañones, ríos y embalses en Mendoza.', photo_paths = array['/flyers/san-rafael.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Intis', meal_plan = nullif('Media pensión', ''),
    included = array['Bus semi cama','Hotel Intis','Media pensión']::text[], excluded = array[]::text[], duration_days = 5, reference_price = 365000, currency = 'ARS', terms = 'Valor del viaje: $350.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Intis', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-15'::date, 5, 365000, 'San Rafael'),
      ('2027-02-11'::date, 5, 365000, 'San Rafael')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Bombinhas' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Bombinhas', 'Brasil') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Bombinhas · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Bombinhas · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Diez días de playas transparentes en Santa Catarina.', photo_paths = array['/flyers/bombinhas-camboriu.jpg']::text[], transport = 'Bus semi cama', hotel = 'Pousada Don Pablo', meal_plan = nullif('Media pensión', ''),
    included = array['Bus semi cama','Pousada Don Pablo','Media pensión']::text[], excluded = array[]::text[], duration_days = 10, reference_price = 670, currency = 'USD', terms = 'Valor del viaje: USD 800 · USD 750 · USD 630 por persona, más USD 40 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Pousada Don Pablo', 60, v.price, 'USD', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-24'::date, 10, 840, 'Bombinhas'),
      ('2027-02-21'::date, 10, 790, 'Bombinhas'),
      ('2027-03-05'::date, 10, 670, 'Bombinhas')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Camboriú' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Camboriú', 'Brasil') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Camboriú · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Camboriú · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Ocho días en Balneário Camboriú.', photo_paths = array['/flyers/bombinhas-camboriu.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel 3 estrellas', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel 3 estrellas','Desayuno']::text[], excluded = array[]::text[], duration_days = 8, reference_price = 490, currency = 'USD', terms = 'Valor del viaje: USD 485 · USD 450 por persona, más USD 40 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel 3 estrellas', 60, v.price, 'USD', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-02'::date, 8, 525, 'Camboriú'),
      ('2027-01-07'::date, 8, 525, 'Camboriú'),
      ('2027-01-12'::date, 8, 525, 'Camboriú'),
      ('2027-01-17'::date, 8, 525, 'Camboriú'),
      ('2027-01-22'::date, 8, 525, 'Camboriú'),
      ('2027-01-27'::date, 8, 525, 'Camboriú'),
      ('2027-02-01'::date, 8, 490, 'Camboriú'),
      ('2027-02-06'::date, 8, 490, 'Camboriú'),
      ('2027-02-11'::date, 8, 490, 'Camboriú'),
      ('2027-02-16'::date, 8, 490, 'Camboriú'),
      ('2027-02-21'::date, 8, 490, 'Camboriú')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Florianópolis' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Florianópolis', 'Brasil') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Florianópolis · Carnaval' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Florianópolis · Carnaval') returning id into pack; end if;
  update public.packages set description = 'Carnaval en Brasil, con base en Canasvieiras.', photo_paths = array['/flyers/florianopolis-carnaval.jpg']::text[], transport = 'Bus mix', hotel = 'Hotel Residencial Salinas', meal_plan = nullif('', ''),
    included = array['Bus mix','Hotel Residencial Salinas, Canasvieiras']::text[], excluded = array['Gastos migratorios ($20.000)']::text[], duration_days = 8, reference_price = 335, currency = 'USD', terms = 'Valor del viaje: USD 530 · USD 420 · USD 350 · USD 315 por persona, más USD 20 de gastos de reserva. Los precios que ves ya los incluyen. El valor depende de la habitación (doble, triple, cuádruple o quíntuple). Coche cama: adicional de USD 40. Gastos migratorios: $20.000, se abonan aparte en pesos.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus mix', 'Hotel Residencial Salinas', 60, v.price, 'USD', 'preparing', true, '[{"label": "Hab. doble · bus mix", "price": 550}, {"label": "Hab. triple · bus mix", "price": 440}, {"label": "Hab. cuádruple · bus mix", "price": 370}, {"label": "Hab. quíntuple · bus mix", "price": 335}, {"label": "Hab. doble · coche cama", "price": 590}, {"label": "Hab. triple · coche cama", "price": 480}, {"label": "Hab. cuádruple · coche cama", "price": 410}, {"label": "Hab. quíntuple · coche cama", "price": 375}]'::jsonb
    from (values
      ('2027-02-03'::date, 8, 550, 'Florianópolis Carnaval')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'San Clemente' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'San Clemente', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'San Clemente · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'San Clemente · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Playa en San Clemente, con salidas de 4 y 5 días todas las semanas.', photo_paths = array['/flyers/costa-atlantica.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Santa Elena', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel Santa Elena','Desayuno']::text[], excluded = array[]::text[], duration_days = 4, reference_price = 240000, currency = 'ARS', terms = 'Valor del viaje: $225.000 · $275.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Santa Elena', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-08'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-01-15'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-01-22'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-01-29'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-02-05'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-02-12'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-02-19'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-02-26'::date, 4, 240000, 'San Clemente 4 días'),
      ('2027-01-04'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-01-11'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-01-18'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-01-25'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-02-01'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-02-08'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-02-15'::date, 5, 290000, 'San Clemente 5 días'),
      ('2027-02-22'::date, 5, 290000, 'San Clemente 5 días')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Santa Teresita' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Santa Teresita', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Santa Teresita · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Santa Teresita · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Playa en Santa Teresita, con salidas de 4 y 5 días todas las semanas.', photo_paths = array['/flyers/costa-atlantica.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Gran Alfonzo', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel Gran Alfonzo','Desayuno']::text[], excluded = array[]::text[], duration_days = 4, reference_price = 240000, currency = 'ARS', terms = 'Valor del viaje: $225.000 · $275.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Gran Alfonzo', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-08'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-01-15'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-01-22'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-01-29'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-02-05'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-02-12'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-02-19'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-02-26'::date, 4, 240000, 'Santa Teresita 4 días'),
      ('2027-01-04'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-01-11'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-01-18'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-01-25'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-02-01'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-02-08'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-02-15'::date, 5, 290000, 'Santa Teresita 5 días'),
      ('2027-02-22'::date, 5, 290000, 'Santa Teresita 5 días')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  select id into dest from public.destinations where organization_id = org and name = 'Mar de Ajó' limit 1;
  if dest is null then insert into public.destinations (organization_id, name, country) values (org, 'Mar de Ajó', 'Argentina') returning id into dest; end if;
  select id into pack from public.packages where organization_id = org and name = 'Mar de Ajó · Verano 2027' limit 1;
  if pack is null then insert into public.packages (organization_id, destination_id, name) values (org, dest, 'Mar de Ajó · Verano 2027') returning id into pack; end if;
  update public.packages set description = 'Playa en Mar de Ajó, con salidas de 4 y 5 días todas las semanas.', photo_paths = array['/flyers/costa-atlantica.jpg']::text[], transport = 'Bus semi cama', hotel = 'Hotel Gran Bacu', meal_plan = nullif('Desayuno', ''),
    included = array['Bus semi cama','Hotel Gran Bacu','Desayuno']::text[], excluded = array[]::text[], duration_days = 4, reference_price = 240000, currency = 'ARS', terms = 'Valor del viaje: $225.000 · $275.000 por persona, más $15.000 de gastos de reserva. Los precios que ves ya los incluyen.', status = 'active', published = true where id = pack;
  insert into public.trips (organization_id, package_id, name, departure_date, return_date, transport, hotel, capacity, price_per_passenger, currency, status, published, fares)
    select org, pack, v.label, v.d, v.d + (v.days - 1), 'Bus semi cama', 'Hotel Gran Bacu', 60, v.price, 'ARS', 'preparing', true, '[]'::jsonb
    from (values
      ('2027-01-08'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-01-15'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-01-22'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-01-29'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-02-05'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-02-12'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-02-19'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-02-26'::date, 4, 240000, 'Mar de Ajó 4 días'),
      ('2027-01-04'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-01-11'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-01-18'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-01-25'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-02-01'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-02-08'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-02-15'::date, 5, 290000, 'Mar de Ajó 5 días'),
      ('2027-02-22'::date, 5, 290000, 'Mar de Ajó 5 días')
    ) as v(d, days, price, label)
    where not exists (select 1 from public.trips t where t.package_id = pack and t.departure_date = v.d);

  update public.packages p set description = v.d from (values
  ('Mar del Plata · Fin de Año','El último atardecer del año, frente al mar. Salís el 31 de diciembre y arrancás el 2027 en la costa: cuatro días en el Hotel Le Mirage, con desayuno y bus semi cama. Vos elegís con quién brindar; el viaje ya está armado.'),
  ('Mar del Plata · Verano 2027','Mañanas de playa, tarde en la rambla y la foto con los lobos marinos. Cuatro días y tres noches en el Hotel Le Mirage, con desayuno y bus semi cama. Hay salidas en enero y febrero: elegís la fecha que te quede cómoda.'),
  ('Carlos Paz · Fin de Año','Despedí el año entre las sierras y el lago, sin cocinar ni organizar nada. Cinco días en el Hotel Palmas del Lago, con media pensión, bus semi cama y la cena y el brindis de fin de año incluidos.'),
  ('Carlos Paz · Verano 2027','Días de río y sierras, noches para salir a pasear. Cinco días en el Hotel Palmas del Lago con media pensión: el desayuno y una comida ya están resueltos. Viajás en bus semi cama.'),
  ('Cataratas del Iguazú','El ruido del agua se escucha antes de verla. En un mismo viaje recorrés las Cataratas del lado brasileño, las Ruinas de San Ignacio y las Minas de Wanda. Seis días con Hotel Alibertti y desayuno; podés sumar coche cama.'),
  ('Federación · Termas','Tres días para bajar un cambio: agua termal, mate junto al lago y nada apurado. Hotel Federasol con desayuno y bus semi cama. Ideal para una escapada en pareja o en familia.'),
  ('San Rafael · Mendoza','Montañas rojizas y agua color turquesa: la Mendoza que sorprende a quien la ve por primera vez. Cinco días en el Hotel Intis, con media pensión y bus semi cama.'),
  ('Bombinhas · Verano 2027','Una semana larga de mar transparente y playas entre morros. Diez días en la Pousada Don Pablo, con media pensión y bus semi cama. Para quienes quieren vacaciones de verdad, sin mirar el reloj.'),
  ('Camboriú · Verano 2027','Playa de día y ciudad encendida de noche. Ocho días en Balneário Camboriú, en hotel 3 estrellas con desayuno y bus semi cama. Salidas en enero y febrero.'),
  ('Florianópolis · Carnaval','Carnaval en Brasil con base en Canasvieiras, de mar calmo y mucho movimiento. Ocho días en el Hotel Residencial Salinas, en bus mix o coche cama. Elegís habitación doble, triple, cuádruple o quíntuple: cuantos más comparten, menos paga cada uno.'),
  ('San Clemente · Verano 2027','Playa amplia, muelle y ritmo tranquilo, pensado para ir con chicos. Hotel Santa Elena con desayuno y bus semi cama. Elegís 4 o 5 días, con salidas todas las semanas.'),
  ('Santa Teresita · Verano 2027','El clásico de la costa: playa, muelle y centro a pocas cuadras para caminar de noche. Hotel Gran Alfonzo con desayuno y bus semi cama, en viajes de 4 o 5 días.'),
  ('Mar de Ajó · Verano 2027','Para descansar en serio: playas extensas, caminatas largas y tardes de muelle. Hotel Gran Bacu con desayuno y bus semi cama, en viajes de 4 o 5 días.')) as v(n,d), public.organizations o
  where o.id = p.organization_id and o.id = org and p.name = v.n;

  update public.packages p set photo_paths = array['/destinos/nt-camboriu-teleferico.jpg','/destinos/nt-camboriu-rueda.jpg'] || array(select x from unnest(p.photo_paths) x where x like '/flyers/%')
    from public.organizations o where o.id = p.organization_id and o.slug = 'new-travel' and p.name = 'Camboriú · Verano 2027';
  update public.packages p set photo_paths = array['/destinos/nt-floripa-playa.jpg','/destinos/nt-floripa-letras.jpg'] || array(select x from unnest(p.photo_paths) x where x like '/flyers/%')
    from public.organizations o where o.id = p.organization_id and o.slug = 'new-travel' and p.name = 'Florianópolis · Carnaval';
  update public.packages p set photo_paths = array['/destinos/nt-bariloche-puente.jpg','/destinos/nt-bariloche-llao-llao.jpg','/destinos/nt-bariloche-costa.jpg','/destinos/nt-bariloche-centro-civico.jpg','/destinos/nt-bariloche-bosque.jpg'] || array(select x from unnest(p.photo_paths) x where x like '/flyers/%')
    from public.organizations o where o.id = p.organization_id and o.slug = 'new-travel' and p.name = 'Bariloche en grupo';

  insert into public.website_content (organization_id, key, content) values (org, 'site', jsonb_build_object('address', 'Arieta 3454, Oficina 6 - San Justo'))
    on conflict (organization_id, key) do update set content = public.website_content.content || excluded.content;
end $$;
