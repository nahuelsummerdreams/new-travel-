-- La demo queda aislada de la agencia real y es coherente.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select t.ok((select count(*) from passengers where organization_id='d0000000-0000-4000-8000-000000000000')=0,'la agencia real no ve la demo');
reset role;
select t.ok((select count(*) from reservations where organization_id='d0000000-0000-4000-8000-000000000000')=102,'demo cargada una sola vez aunque se repita');
select t.ok(not exists (select 1 from reservation_balances b join reservations r on r.id=b.reservation_id where r.organization_id='d0000000-0000-4000-8000-000000000000' and b.balance<0),'demo sin saldos negativos');
select t.ok(not exists (select 1 from public_packages('new-travel') p where p::text like '%demo%'),'la demo no aparece en la web pública');
