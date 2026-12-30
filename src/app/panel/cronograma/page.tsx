import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { MonthGrid } from "@/components/month-grid";
import { MonthSchedule, shortDate } from "@/components/month-schedule";
import { requireProfile } from "@/lib/auth";
import { addDays, isIsoDate, label, shift } from "@/lib/calendar";
import { effectiveTripStatus, tripStatus, type TripStatus } from "@/lib/catalog";
import { formatDate, todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cronograma" };

type Trip = {
  id: string; name: string; departure_date: string; return_date: string; status: TripStatus; capacity: number; departure_time: string | null; return_time: string | null;
  hotel: string | null; transport: string | null; packages: { destinations: { name: string } };
};

export default async function Schedule({ searchParams }: { searchParams: Promise<{ mes?: string; vista?: string }> }) {
  const profile = await requireProfile();
  const { mes, vista } = await searchParams;
  const view = vista === "linea" ? "linea" : "mes";
  const today = todayInArgentina();
  const start = mes && isIsoDate(`${mes}-01`) ? `${mes}-01` : `${today.slice(0, 7)}-01`;
  const next = shift("mes", start, 1);
  const end = addDays(next, -1);

  const supabase = await createClient();
  const result = await supabase.from("trips")
    .select("id, name, departure_date, return_date, status, capacity, departure_time, return_time, hotel, transport, packages!inner(destinations(name))")
    .lte("departure_date", end).gte("return_date", start).neq("status", "cancelled").order("departure_date").limit(200)
    .returns<Trip[]>();
  if (result.error) throw new Error("No se pudo leer el cronograma.");
  const trips = result.data.map((t) => ({ ...t, status: effectiveTripStatus(t, today) }));
  const ids = trips.map((t) => t.id);
  const [occupancy, itinerary] = ids.length ? await Promise.all([
    supabase.from("trip_occupancy").select("trip_id, occupied").in("trip_id", ids),
    supabase.from("trip_itinerary").select("trip_id, activity_date, title").in("trip_id", ids).gte("activity_date", start).lte("activity_date", end),
  ]) : [null, null];
  if (occupancy?.error || itinerary?.error) throw new Error("No se pudo leer el cronograma.");
  const occupied = new Map(occupancy?.data?.map((o) => [o.trip_id, o.occupied as number]));

  const departures = trips.filter((t) => t.departure_date >= start);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cronograma</h1>
          <p className="text-slate-500 first-letter:uppercase">{label("mes", start)} · {departures.length} {departures.length === 1 ? "salida" : "salidas"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <nav aria-label="Mes" className="flex gap-1">
            <Link className="btn-ghost" href={`/panel/cronograma?vista=${view}&mes=${shift("mes", start, -1).slice(0, 7)}`} aria-label="Mes anterior">←</Link>
            <Link className="btn-ghost" href={`/panel/cronograma?vista=${view}`}>Este mes</Link>
            <Link className="btn-ghost" href={`/panel/cronograma?vista=${view}&mes=${next.slice(0, 7)}`} aria-label="Mes siguiente">→</Link>
          </nav>
          <Link className="btn-ghost" href={`/panel/calendario?fecha=${start}`}>Ver calendario</Link>
          {profile.role === "admin" && <Link className="btn" href="/panel/salidas/nueva">Cargar salida</Link>}
        </div>
      </header>

      <nav aria-label="Vista del cronograma" className="inline-flex gap-1 rounded-2xl bg-slate-200/70 p-1">
        {([["mes", "Mes"], ["linea", "Línea de tiempo"]] as const).map(([v, l]) => (
          <Link key={v} href={`/panel/cronograma?vista=${v}&mes=${start.slice(0, 7)}`} aria-current={view === v ? "page" : undefined}
            className={`rounded-xl px-5 py-2 text-sm font-bold transition ${view === v ? "bg-brand-900 text-white shadow" : "text-slate-600 hover:bg-white"}`}>{l}</Link>
        ))}
      </nav>

      {view === "linea" ? (
  <MonthSchedule start={start} end={end} today={today} isAdmin={profile.role === "admin"} activities={itinerary?.data ?? []}
          trips={trips.map((t) => ({ ...t, label: t.packages.destinations.name, occupied: occupied.get(t.id) ?? 0 }))} />
      ) : (
        <MonthGrid start={start} today={today} isAdmin={profile.role === "admin"} trips={trips.map((t) => ({ ...t, label: t.packages.destinations.name, occupied: occupied.get(t.id) ?? 0 }))} />
      )}

      {view === "linea" && trips.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Salidas del mes">
          {trips.map((t) => (
            <li key={t.id}>
              <Link href={`/panel/salidas/${t.id}`} className="card flex gap-4 !p-4 transition hover:border-brand-500">
                <span className="w-12 shrink-0 text-center"><span className="block text-2xl font-bold tabular-nums">{t.departure_date.slice(8)}</span>
                  <span className="text-xs font-semibold text-accent-ink uppercase">{label("mes", t.departure_date).slice(0, 3)}</span></span>
                <span className="min-w-0 text-sm"><strong className="block truncate">{t.name}</strong>
                  <span className="block text-slate-500">Vuelve {shortDate(t.return_date)} · {occupied.get(t.id) ?? 0}/{t.capacity}</span>
                  <span className="block truncate text-slate-500">{[t.hotel, t.transport].filter(Boolean).join(" · ") || "Hotel y transporte sin definir"}</span>
                  <Badge tone={t.status === "confirmed" || t.status === "in_progress" ? "green" : "slate"}>{tripStatus[t.status]}</Badge></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
