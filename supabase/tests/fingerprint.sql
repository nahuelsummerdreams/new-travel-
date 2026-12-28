select kind, count(*) n, md5(string_agg(line, E'\n' order by line collate "C")) hash from (
  select 'columns' kind, table_name||'.'||column_name||':'||udt_name||':'||is_nullable||':'||coalesce(column_default,'') line
    from information_schema.columns where table_schema='public'
  union all select 'functions', n.nspname||'.'||p.proname||':'||regexp_replace(p.prosrc,'\s+',' ','g')||':'||p.prosecdef
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private')
  union all select 'constraints', conrelid::regclass::text||':'||pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace
  union all select 'policies', tablename||':'||policyname||':'||cmd||':'||coalesce(qual,'')||':'||coalesce(with_check,'') from pg_policies where schemaname='public'
  union all select 'grants', table_name||':'||grantee||':'||privilege_type from information_schema.role_table_grants
    where table_schema='public' and grantee in ('anon','authenticated')
  union all select 'triggers', event_object_table||':'||trigger_name||':'||event_manipulation||':'||action_timing from information_schema.triggers where trigger_schema='public'
) x group by kind order by kind;
