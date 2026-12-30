import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { addDays, days, isIsoDate, label, shift } from "@/lib/calendar";
import { effectiveTripStatus, tripStatus, type TripStatus } from "@/lib/catalog";
import { bar } from "@/lib/dashboard";
import { formatDate, todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cronograma" };

type Trip = {
  id: string; name: string; departure_date: string; return_date: string; status: TripStatus; capacity: number;
  hotel: string | null; transport: string | null; packages: { destinations: { name: string } };
};

const color: Record<TripStatus, string> = {
  draft: "bg-slate-300 text-slate-800", preparing: "bg-accent text-brand-900", confirmed: "bg-brand-500 text-white",
  in_progress: "bg-brand-900 text-white", finished: "bg-slate-200 text-slate-600", cancelled: "bg-red-100 text-red-800",
};
const legend: TripStatus[] = ["confirmed", "preparing", "in_progress", "draft", "finished"];
const shortDate = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

export default async function Schedule({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const profile = await requireProfile();
  const { mes } = await searchParams;
  const today = todayInArgentina();
  const start = mes && isIsoDate(`${mes}-01`) ? `${mes}-01` : `${today.slice(0, 7)}-01`;
  const next = shift("mes", start, 1);
  const end = addDays(next, -1);
  const month = days(start, end);

  const supabase = await createClient();
  const result = await supabase.from("trips")
    .select("id, name, departure_date, return_date, status, capacity, hotel, transport, packages!inner(destinations(name))")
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

  const weekend = (d: string) => [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay());
  const letter = (d: string) => ["D", "L", "M", "M", "J", "V", "S"][new Date(`${d}T00:00:00Z`).getUTCDay()];
  const columns = { gridTemplateColumns: `repeat(${month.length}, minmax(0, 1fr))` };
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
            <Link className="btn-ghost" href={`/panel/cronograma?mes=${shift("mes", start, -1).slice(0, 7)}`} aria-label="Mes anterior">←</Link>
            <Link className="btn-ghost" href="/panel/cronograma">Este mes</Link>
            <Link className="btn-ghost" href={`/panel/cronograma?mes=${next.slice(0, 7)}`} aria-label="Mes siguiente">→</Link>
          </nav>
          <Link className="btn-ghost" href={`/panel/calendario?fecha=${start}`}>Ver calendario</Link>
          {profile.role === "admin" && <Link className="btn" href="/panel/salidas/nueva">Cargar salida</Link>}
        </div>
      </header>

      <section className="card !p-0" aria-label="Línea de tiempo del mes">
        <div className="overflow-x-auto">
          <div className="min-w-[52rem]">
            <div className="flex border-b border-slate-200">
              <div className="sticky left-0 z-10 w-44 shrink-0 bg-white px-3 py-2 text-xs font-semibold text-slate-500">Salida</div>
              <div className="grid flex-1" style={columns}>
                {month.map((d) => (
                  <div key={d} className={`py-1 text-center text-[11px] leading-tight ${weekend(d) ? "bg-slate-100" : ""} ${d === today ? "!bg-brand-900 font-bold text-white" : "text-slate-500"}`}>
                    {letter(d)}<span className="block font-semibold tabular-nums">{Number(d.slice(8))}</span>
                  </div>
                ))}
              </div>
            </div>
            {trips.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-600">No hay salidas en este mes. {profile.role === "admin" ? "Cargá una y aparece acá sola." : "Cuando un socio cargue una, aparece acá."}</p>
            ) : (
              <ul>
                {trips.map((t) => {
                  const pos = bar(start, month.length, t.departure_date, t.return_date)!;
                  return (
                    <li key={t.id} className="flex border-b border-slate-100 last:border-0">
                      <Link href={`/panel/salidas/${t.id}`} className="sticky left-0 z-10 w-44 shrink-0 bg-white px-3 py-2 text-sm hover:text-brand-600">
                        <span className="block truncate font-semibold">{t.packages.destinations.name}</span>
                        <span className="block text-xs text-slate-500 tabular-nums">{occupied.get(t.id) ?? 0}/{t.capacity} pasajeros</span>
                      </Link>
                      <div className="relative min-h-14 flex-1">
                        <div aria-hidden className="absolute inset-0 grid" style={columns}>
                          {month.map((d) => <span key={d} className={`border-l border-slate-100 ${weekend(d) ? "bg-slate-50" : ""} ${d === today ? "!bg-brand-100" : ""}`} />)}
                        </div>
                        <Link href={`/panel/salidas/${t.id}`} title={`${t.name}: ${formatDate(t.departure_date)} al ${formatDate(t.return_date)} · ${tripStatus[t.status]}`}
                          className={`absolute top-3 h-8 overflow-hidden px-2 text-xs leading-8 font-semibold whitespace-nowrap shadow-sm transition hover:brightness-110 ${color[t.status]} ${t.departure_date >= start ? "rounded-l-full" : ""} ${t.return_date <= end ? "rounded-r-full" : ""}`}
                          style={{ left: `${pos.left}%`, width: `${pos.width}%` }}>
                          {shortDate(t.departure_date)} → {shortDate(t.return_date)}
                        </Link>
                        {itinerary?.data?.filter((a) => a.trip_id === t.id).map((a, i) => (
                          <span key={i} title={`${formatDate(a.activity_date)}: ${a.title}`} className="absolute bottom-1 size-1.5 rounded-full bg-brand-900"
                            style={{ left: `calc(${((month.indexOf(a.activity_date) + 0.5) / month.length) * 100}% - 3px)` }} />
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
        <p className="flex flex-wrap gap-4 border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
          {legend.map((s) => <span key={s} className="flex items-center gap-1.5"><i className={`inline-block size-3 rounded-full ${color[s].split(" ")[0]}`} />{tripStatus[s]}</span>)}
          <span className="flex items-center gap-1.5"><i className="inline-block size-1.5 rounded-full bg-brand-900" />Actividad del viaje</span>
        </p>
      </section>

      {trips.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Salidas del mes">
          {trips.map((t) => (
            <li key={t.id}>
              <Link href={`/panel/salidas/${t.id}`} className="card flex gap-4 !p-4 transition hover:border-brand-500">
                <span className="w-12 shrink-0 text-center"><span className="block text-2xl font-bold tabular-nums">{t.departure_date.slice(8)}</span>
                  <span className="text-xs font-semibold text-accent uppercase">{label("mes", t.departure_date).slice(0, 3)}</span></span>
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
