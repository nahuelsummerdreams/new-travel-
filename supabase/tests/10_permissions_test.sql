\set ON_ERROR_STOP on
insert into auth.users (id) values
 ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),
 ('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d');
insert into public.organizations (id,name,slug) values ('99999999-9999-9999-9999-999999999999','Otra','otra');
insert into public.profiles (id,organization_id,full_name,email,role)
  select '00000000-0000-0000-0000-00000000000a', id,'Socio','a@x.test','admin' from public.organizations where slug='new-travel';
insert into public.profiles (id,organization_id,full_name,email,role)
  select '00000000-0000-0000-0000-00000000000b', id,'Recep','b@x.test','receptionist' from public.organizations where slug='new-travel';
insert into public.profiles (id,organization_id,full_name,email,role) values
 ('00000000-0000-0000-0000-00000000000c','99999999-9999-9999-9999-999999999999','Ajeno','c@x.test','admin');
-- d = usuario autenticado sin perfil

create schema t; grant usage on schema t to anon, authenticated;
create function t.ok(cond boolean, msg text) returns void language plpgsql as
 $$ begin if cond is not true then raise exception 'FALLÓ: %', msg; end if; raise notice 'ok - %', msg; end $$;
create function t.denied(q text, msg text) returns void language plpgsql as $$
declare n int;
begin
  begin execute q; get diagnostics n = row_count; exception when others then raise notice 'ok - % (%)', msg, sqlerrm; return; end;
  if n > 0 then raise exception 'FALLÓ: % se permitió', msg; end if;
  raise notice 'ok - % (0 filas)', msg;
end $$;

-- Socio
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into destinations (id,organization_id,name) values ('10000000-0000-0000-0000-000000000001', private.current_org(),'Brasil');
insert into packages (id,organization_id,destination_id,name,status,published,reference_price)
 values ('20000000-0000-0000-0000-000000000001', private.current_org(),'10000000-0000-0000-0000-000000000001','Brasil','active',true,1200000);
insert into trips (id,organization_id,package_id,name,departure_date,return_date,capacity,price_per_passenger,status,published)
 values ('30000000-0000-0000-0000-000000000001', private.current_org(),'20000000-0000-0000-0000-000000000001','Brasil Enero',current_date+10,current_date+17,2,1200000,'confirmed',true);

-- Recepción
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into passengers (id,organization_id,first_name,last_name,dni) values
 ('40000000-0000-0000-0000-000000000001', private.current_org(),'Juan','Pérez','30.111.222'),
 ('40000000-0000-0000-0000-000000000002', private.current_org(),'Ana','Pérez','31111222'),
 ('40000000-0000-0000-0000-000000000003', private.current_org(),'Luis','Gómez','32111222');
select t.ok((select dni from passengers where first_name='Juan')='30111222','DNI normalizado');
select t.denied($q$insert into passengers (organization_id,first_name,last_name,dni) values (private.current_org(),'X','Y','30111222')$q$,'DNI duplicado');
update passengers set phone='11 5555' where first_name='Juan';
select t.ok((select phone from passengers where first_name='Juan')='11 5555','recepción edita teléfono');
select t.denied($q$update passengers set first_name='Otro'$q$,'recepción no cambia nombre');
select t.denied($q$update passengers set last_name='Otro'$q$,'recepción no cambia apellido');
select t.denied($q$delete from passengers$q$,'recepción no elimina pasajeros');
select t.denied($q$update trips set price_per_passenger=1$q$,'recepción no cambia precios');
select t.denied($q$update packages set published=false$q$,'recepción no publica');
select t.denied($q$update profiles set role='admin'$q$,'recepción no se autoasigna rol');
select t.ok((select count(*) from users_activity)=0,'recepción no ve auditoría');
select t.denied($q$delete from users_activity$q$,'recepción no toca auditoría');
select t.denied($q$select create_reservation('30000000-0000-0000-0000-000000000001', array['40000000-0000-0000-0000-000000000001']::uuid[], '40000000-0000-0000-0000-000000000001', 10)$q$,'recepción no altera precio de reserva');
select create_reservation('30000000-0000-0000-0000-000000000001',
 array['40000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002']::uuid[],'40000000-0000-0000-0000-000000000001') as rid \gset
select t.denied($q$select create_reservation('30000000-0000-0000-0000-000000000001', array['40000000-0000-0000-0000-000000000003']::uuid[], '40000000-0000-0000-0000-000000000003')$q$,'sin sobreventa de cupos');
select register_payment(:'rid', 200000, 'cash', 'deposit') as p1 \gset
select register_payment(:'rid', 300000, 'transfer');
select register_payment(:'rid', 200000, 'card');
select t.ok((select balance from reservation_balances where reservation_id=:'rid')=1700000,'saldo = 2.400.000 - 700.000');
select t.ok((select status from reservations where id=:'rid')='reserved','el primer pago pasa a Reservada');
select t.denied(format('select register_payment(%L, 9999999, ''cash'')', :'rid'),'no se cobra más que el saldo');
select t.denied($q$delete from payments$q$,'recepción no elimina pagos');
select t.denied($q$update payments set amount=1$q$,'recepción no edita pagos');
select t.denied(format('select void_payment(%L, ''x'')', :'p1'),'recepción no anula pagos');

-- Socio anula
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select void_payment(:'p1','cargado por error');
select t.ok((select balance from reservation_balances where reservation_id=:'rid')=1900000,'anulación recalcula saldo');
select t.ok((select count(*) from payments)=3,'el pago anulado se conserva');
update passengers set first_name='Juan Carlos' where id='40000000-0000-0000-0000-000000000001';
select t.ok((select count(*) from users_activity where table_name='passengers' and action='update' and old_values->>'first_name'='Juan')>=1,'auditoría guarda valor anterior');
select t.denied($q$delete from users_activity$q$,'ni el socio borra auditoría');
insert into rooms (id,organization_id,trip_id,room_number,capacity) values ('50000000-0000-0000-0000-000000000001', private.current_org(),'30000000-0000-0000-0000-000000000001','101',1);
insert into room_assignments values (private.current_org(),'30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001');
select t.denied($q$insert into room_assignments values (private.current_org(),'30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002')$q$,'habitación no supera capacidad');
select t.denied($q$update trips set capacity=1$q$,'capacidad no menor a ocupados');

select t.ok((dashboard_stats()->'money'->0->>'pending')::numeric=1900000,'dashboard del socio calcula pendiente');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select t.ok(dashboard_stats()->>'money' is null,'recepción no recibe totales financieros');
select t.denied($q$select add_team_member('00000000-0000-0000-0000-00000000000d','X','admin')$q$,'recepción no crea usuarios');

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select t.denied($q$insert into passenger_list_versions (organization_id,trip_id,version,snapshot) values (private.current_org(),'30000000-0000-0000-0000-000000000001',1,'[]')$q$,'recepción no crea versiones definitivas');
select t.denied($q$select report_summary('2000-01-01','2100-01-01')$q$,'recepción no ve reportes');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into passenger_list_versions (organization_id,trip_id,version,snapshot) values (private.current_org(),'30000000-0000-0000-0000-000000000001',99,'[]');
insert into passenger_list_versions (organization_id,trip_id,version,snapshot) values (private.current_org(),'30000000-0000-0000-0000-000000000001',99,'[]');
select t.ok((select array_agg(version order by version) from passenger_list_versions)=array[1,2],'la base numera las versiones');
select t.denied($q$update passenger_list_versions set snapshot='[1]'$q$,'una versión definitiva no se modifica');
select t.denied($q$delete from passenger_list_versions$q$,'una versión definitiva no se borra');
select t.ok((report_summary('2000-01-01','2100-01-01')->'money'->0->>'collected')::numeric=500000,'reporte: cobrado excluye anulados');
select t.ok((report_summary('2000-01-01','2100-01-01')->'by_destination'->0->>'value')::int=2,'reporte: pasajeros por destino');

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select t.denied($q$select growth_series()$q$,'recepción no ve crecimiento');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select t.ok(jsonb_array_length(growth_series())=24 and (growth_series()->23->>'collected_ars')::numeric=500000,'crecimiento: 24 meses, cobrado sin anulados');

-- Cambio de pasajeros
reset role;
update trips set capacity = 3 where id = '30000000-0000-0000-0000-000000000001';
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select t.denied(format('select set_reservation_passengers(%L, array[''40000000-0000-0000-0000-000000000001'']::uuid[], ''40000000-0000-0000-0000-000000000001'')', :'rid'),'recepción no cambia pasajeros');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select t.ok((select number from reservations where id=:'rid')=1,'la reserva tiene número correlativo');
select set_reservation_passengers(:'rid', array['40000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003']::uuid[], '40000000-0000-0000-0000-000000000001');
select t.ok((select total_price from reservations where id=:'rid')=3600000,'agregar pasajero suma su precio');
select t.ok((select balance from reservation_balances where reservation_id=:'rid')=3100000,'los pagos se conservan');
select t.denied(format('select set_reservation_passengers(%L, array[''40000000-0000-0000-0000-000000000002'']::uuid[], ''40000000-0000-0000-0000-000000000002'', 100)', :'rid'),'no baja el precio por debajo de lo cobrado');
select set_reservation_passengers(:'rid', array['40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003']::uuid[], '40000000-0000-0000-0000-000000000002');
select t.ok((select count(*) from room_assignments where passenger_id='40000000-0000-0000-0000-000000000001')=0,'quien sale de la reserva libera su habitación');
reset role;
update trips set capacity = 2 where id = '30000000-0000-0000-0000-000000000001';
set role authenticated;

-- Caja y alertas
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select t.denied($q$insert into cash_movements (organization_id,kind,concept,amount,method,moved_on) values (private.current_org(),'expense','x',1,'cash',current_date)$q$,'recepción no carga caja');
select t.ok((select count(*) from cash_movements)=0 and (select count(*) from cash_book where source='cash')=0,'recepción no ve movimientos de caja');
select t.denied($q$select cash_totals('2000-01-01','2100-01-01')$q$,'recepción no ve totales de caja');
select t.ok(jsonb_array_length(alerts())>0,'recepción ve alertas operativas');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into cash_movements (organization_id,kind,concept,amount,method,moved_on) values (private.current_org(),'expense','Micro',100000,'transfer',current_date);
select t.ok((cash_totals('2000-01-01','2100-01-01')->0->>'balance')::numeric=400000,'saldo de caja = cobrado - egresos, sin anulados');
select t.denied($q$update cash_movements set amount=1$q$,'un movimiento de caja no se edita');
select t.denied($q$delete from cash_movements$q$,'un movimiento de caja no se borra');
select t.denied(format('insert into cash_movements (organization_id,kind,concept,amount,method,moved_on,reservation_id) values (private.current_org(),''refund'',''x'',1,''cash'',current_date,%L)', :'rid'),'no se devuelve sobre una reserva activa');
select void_cash_movement((select id from cash_movements limit 1), 'error');
select t.ok((cash_totals('2000-01-01','2100-01-01')->0->>'balance')::numeric=500000,'anular recalcula la caja');

-- Cuotas y documentación de recepción
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into passenger_documents (organization_id,passenger_id,doc_type,status) values (private.current_org(),'40000000-0000-0000-0000-000000000002','dni','complete');
select t.ok((select count(*) from passenger_documents where doc_type='dni')>=1,'recepción carga documentación');
select t.denied($q$delete from passenger_documents$q$,'recepción no borra documentación');
select t.denied($q$update passenger_documents set status='pending'$q$,'recepción no modifica documentación');
select t.denied($q$update passengers set dni='99999999'$q$,'recepción no cambia DNI');
select set_payment_plan(:'rid', 3, current_date);
select t.ok((select count(*) from installments where reservation_id=:'rid')=3 and (select sum(amount) from installments where reservation_id=:'rid')=(select balance from reservation_balances where reservation_id=:'rid'),'las cuotas suman el saldo');
select t.ok(not (select bool_or(paid) from installment_status where reservation_id=:'rid'),'ninguna cuota paga todavía');
select register_payment(:'rid', (select amount from installments where reservation_id=:'rid' and number=1), 'cash');
select t.ok((select array_agg(paid order by number) from installment_status where reservation_id=:'rid')=array[true,false,false],'el pago cubre la primera cuota');
select t.denied($q$update installments set amount=1$q$,'las cuotas no se editan a mano');

-- Inscripción con habitación
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into trips (id,organization_id,package_id,name,departure_date,return_date,capacity,price_per_passenger,status)
 values ('30000000-0000-0000-0000-000000000002', private.current_org(),'20000000-0000-0000-0000-000000000001','Brasil Feb',current_date+40,current_date+47,10,1000,'confirmed');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select enroll_passengers('30000000-0000-0000-0000-000000000002', array['40000000-0000-0000-0000-000000000001']::uuid[], '40000000-0000-0000-0000-000000000001', 3) as e1 \gset
select enroll_passengers('30000000-0000-0000-0000-000000000002', array['40000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000001']::uuid[], '40000000-0000-0000-0000-000000000002', 3) as e2 \gset
select t.ok(:'e1' <> :'e2' and (select count(distinct room_id) from room_assignments where trip_id='30000000-0000-0000-0000-000000000002')=1
  and (select count(*) from room_assignments where trip_id='30000000-0000-0000-0000-000000000002')=2,'recepción inscribe y el segundo se suma a la habitación del primero');
select t.denied($q$select enroll_passengers('30000000-0000-0000-0000-000000000002', array['40000000-0000-0000-0000-000000000003','40000000-0000-0000-0000-000000000001']::uuid[], '40000000-0000-0000-0000-000000000003', 2)$q$,'no mezcla tipos de habitación');
select t.ok((select count(*) from reservations where trip_id='30000000-0000-0000-0000-000000000002')=2,'si la habitación falla, no queda una reserva a medias');
select t.denied($q$insert into rooms (organization_id,trip_id,room_number,capacity) values (private.current_org(),'30000000-0000-0000-0000-000000000002','X',2)$q$,'recepción no crea habitaciones sueltas');

-- Reserva con pasajeros nuevos
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select book_with_new_passengers('30000000-0000-0000-0000-000000000002', '[{"first_name":"Nuevo","last_name":"Uno","dni":"50111222","birth_date":"1990-01-01"},{"first_name":"Nueva","last_name":"Dos","dni":"50333444","birth_date":"1992-02-02"}]'::jsonb) as nb \gset
select t.ok((select count(*) from reservation_passengers where reservation_id=:'nb')=2,'recepción crea la reserva con pasajeros nuevos');
select t.denied($q$select book_with_new_passengers('30000000-0000-0000-0000-000000000002','[{"first_name":"Otra","last_name":"Persona","dni":"50555666","birth_date":"1990-01-01"},{"first_name":"Repetido","last_name":"X","dni":"50111222","birth_date":"1990-01-01"}]'::jsonb)$q$,'un DNI ya cargado frena la reserva');
select t.ok(not exists(select 1 from passengers where dni='50555666'),'si falla, no queda nadie cargado a medias');

-- Interesados
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
insert into leads (organization_id,name,phone) values (private.current_org(),'Marta','11 4444');
update leads set status='won' where name='Marta';
select t.ok((select status='won' and created_by='00000000-0000-0000-0000-00000000000b' from leads where name='Marta'),'recepción anota y actualiza interesados');
select t.denied($q$delete from leads$q$,'nadie borra interesados desde el panel');
select t.denied($q$update leads set organization_id = gen_random_uuid()$q$,'no se mueve un interesado a otra agencia');

-- Otra agencia
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
select t.ok((select count(*) from passengers)+(select count(*) from trips)+(select count(*) from payments)+(select count(*) from leads)=0,'aislamiento entre agencias');
select t.denied(format('select register_payment(%L, 1, ''cash'')', :'rid'),'otra agencia no cobra reservas ajenas');
select t.denied($q$insert into packages (organization_id,destination_id,name) values (private.current_org(),'10000000-0000-0000-0000-000000000001','x')$q$,'no se referencian datos de otra agencia');

-- Sin perfil
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select t.ok((select count(*) from passengers)+(select count(*) from organizations)=0,'sin perfil no ve nada');

-- Anónimo
set role anon; set request.jwt.claim.sub = '';
select t.denied($q$select * from passengers$q$,'anónimo sin acceso a pasajeros');
select t.denied($q$select * from trips$q$,'anónimo sin acceso a tablas de viajes');
select t.ok((select count(*) from public_packages('new-travel'))=1,'web pública lista paquetes publicados');
select t.ok((select sold_out from public_trips('new-travel')),'web pública marca salida agotada');
reset role;
