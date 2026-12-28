import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { addDays, isIsoDate } from "@/lib/calendar";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { actionLabel, changes, tableLabel } from "@/lib/audit";

export const metadata: Metadata = { title: "Auditoría" };
const PAGE = 30;

export default async function Audit({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const what = params.sobre && params.sobre in tableLabel ? params.sobre : "";
  const who = /^[0-9a-f-]{36}$/i.test(params.usuario ?? "") ? params.usuario! : "";
  const from = params.desde && isIsoDate(params.desde) ? params.desde : "";
  const to = params.hasta && isIsoDate(params.hasta) ? params.hasta : "";
  const page = Math.max(1, Number.parseInt(params.pagina ?? "1", 10) || 1);

  const supabase = await createClient();
  let query = supabase.from("users_activity").select("id, user_id, action, table_name, record_id, old_values, new_values, created_at", { count: "exact" })
    .order("created_at", { ascending: false }).order("id").range((page - 1) * PAGE, page * PAGE - 1);
  if (what) query = query.eq("table_name", what);
  if (who) query = query.eq("user_id", who);
  // Argentina no tiene horario de verano: el desfase es fijo.
  if (from) query = query.gte("created_at", `${from}T00:00:00-03:00`);
  if (to) query = query.lt("created_at", `${addDays(to, 1)}T00:00:00-03:00`);
  const [log, team] = await Promise.all([query, supabase.from("profiles").select("id, full_name").order("full_name")]);
  if ((log.error && log.error.code !== "PGRST103") || team.error) throw new Error("No se pudo leer la auditoría.");
  const names = new Map(team.data.map((u) => [u.id, u.full_name]));
  const pages = Math.max(1, Math.ceil((log.count ?? 0) / PAGE));
  const href = (p: number) => `?${new URLSearchParams({ sobre: what, usuario: who, desde: from, hasta: to, pagina: String(p) })}`;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-semibold">Auditoría</h1>
      <form className="flex flex-wrap items-end gap-2">
        <select className="input !w-auto" name="sobre" defaultValue={what} aria-label="Sobre">
          <option value="">Todo</option>{Object.entries(tableLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select className="input !w-auto" name="usuario" defaultValue={who} aria-label="Usuario">
          <option value="">Todos los usuarios</option>{team.data.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
        </select>
        <label className="text-sm">Desde<input className="input" type="date" name="desde" defaultValue={from} /></label>
        <label className="text-sm">Hasta<input className="input" type="date" name="hasta" defaultValue={to} /></label>
        <button className="btn-ghost">Filtrar</button>
      </form>
      {!log.data?.length ? <p className="card text-sm text-slate-600">No hay movimientos con esos filtros.</p> : (
        <ul className="card divide-y divide-slate-100 !py-1">
          {log.data.map((a) => {
            const diff = changes(a.old_values, a.new_values);
            return (
              <li key={a.id} className="py-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span><strong>{actionLabel[a.action as keyof typeof actionLabel]}</strong> de {tableLabel[a.table_name]?.toLowerCase() ?? a.table_name} · {(a.user_id && names.get(a.user_id)) || "Sistema"}</span>
                  <time className="text-slate-500" dateTime={a.created_at}>{formatDateTime(a.created_at)}</time>
                </div>
                {diff.length > 0 && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs text-brand-600">Ver detalle</summary>
                    <dl className="mt-1 space-y-1 text-xs">
                      {diff.map((c) => (
                        <div key={c.field} className="flex flex-wrap gap-1"><dt className="font-semibold">{c.field}:</dt>
                          <dd className="break-all">{c.before !== null && <span className="text-red-700 line-through">{c.before}</span>} {c.after !== null && <span className="text-brand-600">{c.after}</span>}</dd></div>
                      ))}
                    </dl>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {(pages > 1 || page > 1) && (
        <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link className="btn-ghost" href={href(page - 1)}>Más recientes</Link> : <span />}
          <span className="text-slate-500">Página {page} de {pages}</span>
          {page < pages ? <Link className="btn-ghost" href={href(page + 1)}>Anteriores</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
