-- Documentación privada: ruta {organization_id}/{passenger_id}/{archivo}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('passenger-documents', 'passenger-documents', false, 10485760,
        array['image/jpeg','image/png','image/webp','application/pdf']);

create policy "docs: equipo lee su agencia" on storage.objects for select to authenticated
  using (bucket_id = 'passenger-documents' and (storage.foldername(name))[1] = private.current_org()::text);
create policy "docs: socios suben" on storage.objects for insert to authenticated
  with check (bucket_id = 'passenger-documents' and (storage.foldername(name))[1] = private.current_org()::text and private.is_admin());
create policy "docs: socios eliminan" on storage.objects for delete to authenticated
  using (bucket_id = 'passenger-documents' and (storage.foldername(name))[1] = private.current_org()::text and private.is_admin());
