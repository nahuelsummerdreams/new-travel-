import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { searchTerms } from "@/lib/passengers";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pasajeros" };
const PAGE = 25;

export default async function Passengers({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireProfile();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const archived = params.estado === "archivados";
  const page = Math.max(1, Number.parseInt(String(params.pagina ?? "1"), 10) || 1);

  const supabase = await createClient();
  let query = supabase.from("passengers").select("id, first_name, last_name, dni, phone, city", { count: "exact" })
    .order("last_name").order("first_name").order("id").range((page - 1) * PAGE, page * PAGE - 1);
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  for (const term of searchTerms(q)) query = query.ilike("search_text", `%${term}%`);
  const { data, count, error } = await query;
  // PGRST103: se pidió una página que ya no existe.
  if (error && error.code !== "PGRST103") throw new Error("No se pudieron leer los pasajeros.");
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (p: number) => `/panel/pasajeros?${new URLSearchParams({ q, estado: archived ? "archivados" : "activos", pagina: String(p) })}`;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Pasajeros</h1>
        <Link className="btn" href="/panel/pasajeros/nuevo">Nuevo pasajero</Link>
      </header>
      <form className="flex flex-wrap gap-2" role="search">
        <input className="input !w-auto min-w-0 flex-1" name="q" defaultValue={q} placeholder="Buscar por nombre, apellido o DNI" aria-label="Buscar pasajeros" />
        <select className="input !w-auto" name="estado" defaultValue={archived ? "archivados" : "activos"} aria-label="Estado">
          <option value="activos">Activos</option><option value="archivados">Archivados</option>
        </select>
        <button className="btn-ghost">Buscar</button>
      </form>

      {!data?.length ? (
        <div className="card text-sm text-slate-600">
          {q ? <>No hay coincidencias para “{q}”. <Link className="font-semibold text-brand-600 underline" href="/panel/pasajeros">Ver todos</Link></>
            : archived ? "No hay pasajeros archivados." : "Todavía no hay pasajeros. Cargá el primero con “Nuevo pasajero”."}
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs tracking-wider text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Pasajero</th><th className="px-4 py-3">DNI</th>
                <th className="hidden px-4 py-3 sm:table-cell">Teléfono</th><th className="hidden px-4 py-3 md:table-cell">Localidad</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((p) => (
                <tr key={p.id} className="hover:bg-brand-50">
                  <td className="px-4 py-3"><Link className="font-medium text-brand-600 hover:underline" href={`/panel/pasajeros/${p.id}`}>{p.last_name}, {p.first_name}</Link></td>
                  <td className="px-4 py-3 tabular-nums">{p.dni}</td>
                  <td className="hidden px-4 py-3 sm:table-cell">{p.phone ?? "—"}</td>
                  <td className="hidden px-4 py-3 md:table-cell">{p.city ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(pages > 1 || page > 1) && (
        <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link className="btn-ghost" href={href(page - 1)}>Anterior</Link> : <span />}
          <span className="text-slate-500">Página {page} de {pages}</span>
          {page < pages ? <Link className="btn-ghost" href={href(page + 1)}>Siguiente</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
