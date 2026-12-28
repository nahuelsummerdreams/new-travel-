-- Búsqueda sin distinguir acentos ni mayúsculas: "perez" encuentra "Pérez".
alter table public.passengers add column search_text text generated always as (
  translate(lower(first_name || ' ' || last_name || ' ' || dni), 'áàäâéèëêíìïîóòöôúùüûñ', 'aaaaeeeeiiiioooouuuun')
) stored;
