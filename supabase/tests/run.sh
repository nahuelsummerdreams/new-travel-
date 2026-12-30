#!/usr/bin/env bash
# Levanta un PostgreSQL temporal, aplica las migraciones y corre las pruebas de permisos.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="${PGBIN:-/usr/lib/postgresql/16/bin}"
dir="$(mktemp -d)"
as_pg() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$dir"
cleanup() { as_pg "$bin/pg_ctl -D $dir/data -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$dir"; }
trap cleanup EXIT
as_pg "$bin/initdb -D $dir/data -A trust -E UTF8" >/dev/null
as_pg "$bin/pg_ctl -D $dir/data -o '-p 54329 -k $dir -c listen_addresses=' -l $dir/log -w start" >/dev/null
for f in "$here/00_supabase_stub.sql" "$here"/../migrations/*.sql "$here/10_permissions_test.sql" "$here/../scripts/demo.sql" "$here/../scripts/demo.sql" "$here/20_demo_test.sql" "$here/../scripts/limpiar_pruebas.sql"; do
  psql -h "$dir" -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q -o /dev/null < "$f"
done
echo "PERMISOS: todas las pruebas pasaron"
