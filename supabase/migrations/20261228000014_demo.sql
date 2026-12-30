-- La agencia de demostración es de acceso abierto: no puede subir archivos.
create function private.is_demo() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizations where id = private.current_org() and slug = 'demo')
$$;
revoke all on function private.is_demo from public;
grant execute on function private.is_demo to authenticated;
create policy "demo: sin archivos" on storage.objects as restrictive for insert to authenticated
  with check (not private.is_demo());
