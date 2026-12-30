import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { packageStatus } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Paquetes" };

type Row = {
  id: string; name: string; status: keyof typeof packageStatus; published: boolean; reference_price: number | null;
  currency: "ARS" | "USD"; duration_days: number | null; destinations: { name: string };
};

export default async function Packages({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string }> }) {
  const profile = await requireProfile();
  const { q = "", estado = "" } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("packages")
    .select("id, name, status, published, reference_price, currency, duration_days, destinations(name)").order("name");
  if (estado in packageStatus) query = query.eq("status", estado);
  else query = query.neq("status", "archived");
  if (q.trim()) query = query.ilike("name", `%${q.trim().replace(/[%_\\]/g, "")}%`);
  const { data, error } = await query.returns<Row[]>();
  if (error) throw new Error("No se pudieron leer los paquetes.");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Paquetes</h1>
        {profile.role === "admin" && <Link className="btn" href="/panel/paquetes/nuevo">Nuevo paquete</Link>}
      </header>
      <form className="flex flex-wrap gap-2" role="search">
        <input className="input !w-auto min-w-0 flex-1" name="q" defaultValue={q} placeholder="Buscar por nombre" aria-label="Buscar paquetes" />
        <select className="input !w-auto" name="estado" defaultValue={estado} aria-label="Estado">
          <option value="">Vigentes</option>
          {Object.entries(packageStatus).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn-ghost">Buscar</button>
      </form>
      {data.length === 0 ? <p className="card text-sm text-slate-600">No hay paquetes para mostrar.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => (
            <li key={p.id}>
              <Link href={`/panel/paquetes/${p.id}`} className="card block h-full transition hover:border-brand-500">
                <p className="text-xs font-semibold tracking-wider text-accent-ink uppercase">{p.destinations.name}</p>
                <p className="mt-1 font-semibold">{p.name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {p.duration_days ? `${p.duration_days} días · ` : ""}
                  {p.reference_price == null ? "Sin precio de referencia" : formatMoney(p.reference_price, p.currency)}
                </p>
                <p className="mt-3 flex gap-2">
                  <Badge>{packageStatus[p.status]}</Badge>{p.published && <Badge tone="green">Publicado</Badge>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
