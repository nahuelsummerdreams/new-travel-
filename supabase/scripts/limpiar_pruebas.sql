-- BORRA TODA LA OPERACIÓN. Usar una sola vez, antes de empezar a operar. No se puede deshacer.
-- Conserva: agencia, usuarios, destinos, paquetes y contenido del sitio.
-- También vacía la agencia demo: después volvé a ejecutar demo.sql.
-- Los archivos subidos (documentos) se borran aparte, desde Supabase → Storage.
begin;
truncate table public.installments, public.cash_movements, public.passenger_documents, public.room_assignments, public.rooms, public.payments,
  public.reservation_passengers, public.reservations, public.passenger_list_versions, public.trip_itinerary,
  public.trips, public.passengers, public.leads, public.users_activity cascade;
update public.organizations set receipt_counter = 0, reservation_counter = 0;
commit;
