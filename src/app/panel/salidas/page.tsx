import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { effectiveTripStatus, tripStatus, type TripStatus } from "@/lib/catalog";
import { formatDate, todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Salidas" };

export default async function Trips({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string; periodo?: string }> }) {
  const profile = await requireProfile();
  const { q = "", estado = "", periodo = "proximas" } = await searchParams;
  const past = periodo === "anteriores";
  const supabase = await createClient();
  // "Próximas" incluye los grupos que están viajando: se filtra por fecha de regreso.
  let query = supabase.from("trips").select("id, name, departure_date, return_date, capacity, status")
    .order("departure_date", { ascending: !past }).limit(200);
  query = past ? query.lt("return_date", todayInArgentina()) : query.gte("return_date", todayInArgentina());
  if (estado in tripStatus) query = query.eq("status", estado);
  if (q.trim()) query = query.ilike("name", `%${q.trim().replace(/[%_\\]/g, "")}%`);
  const { data, error } = await query;
  if (error) throw new Error("No se pudieron leer las salidas.");
  const occupancy = data.length
    ? await supabase.from("trip_occupancy").select("trip_id, occupied, available").in("trip_id", data.map((t) => t.id))
    : null;
  if (occupancy?.error) throw new Error("No se pudieron leer los cupos.");
  const seats = new Map(occupancy?.data?.map((o) => [o.trip_id, o]));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Salidas</h1>
        {profile.role === "admin" && <Link className="btn" href="/panel/salidas/nueva">Nueva salida</Link>}
      </header>
      <form className="flex flex-wrap gap-2" role="search">
        <input className="input !w-auto min-w-0 flex-1" name="q" defaultValue={q} placeholder="Buscar por nombre" aria-label="Buscar salidas" />
        <select className="input !w-auto" name="periodo" defaultValue={periodo} aria-label="Período">
          <option value="proximas">Próximas y en curso</option><option value="anteriores">Anteriores</option>
        </select>
        <select className="input !w-auto" name="estado" defaultValue={estado} aria-label="Estado">
          <option value="">Todos los estados</option>
          {Object.entries(tripStatus).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn-ghost">Buscar</button>
      </form>
      {data.length === 0 ? <p className="card text-sm text-slate-600">No hay salidas para mostrar.</p> : (
        <ul className="card divide-y divide-slate-100 !py-1">
          {data.map((t) => {
            const s = seats.get(t.id);
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <Link className="font-medium text-brand-600 hover:underline" href={`/panel/salidas/${t.id}`}>{t.name}</Link>
                  <p className="text-slate-500">{formatDate(t.departure_date)} al {formatDate(t.return_date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums">{s?.occupied ?? 0}/{t.capacity}</span>
                  {s?.available === 0 && <Badge tone="orange">Completo</Badge>}
                  <Badge tone={t.status === "confirmed" ? "green" : t.status === "cancelled" ? "red" : "slate"}>{tripStatus[effectiveTripStatus(t as { status: TripStatus; departure_date: string; return_date: string }, todayInArgentina())]}</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
