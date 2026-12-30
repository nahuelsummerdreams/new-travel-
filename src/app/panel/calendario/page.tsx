import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { days, isIsoDate, label, phaseOn, range, shift, views, type Phase, type View } from "@/lib/calendar";
import { effectiveTripStatus, tripStatus, type TripStatus } from "@/lib/catalog";
import { formatDate, todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Calendario" };

type Trip = {
  id: string; name: string; departure_date: string; return_date: string; status: TripStatus; hotel: string | null;
  transport: string | null; capacity: number; packages: { destinations: { name: string } };
};
type Seats = Map<string, { occupied: number; available: number }>;

const phaseLabel: Record<Phase, string> = { salida: "Sale", regreso: "Vuelve", "ida-y-vuelta": "Ida y vuelta", viajando: "Viajando" };
const chip: Record<Phase, string> = {
  salida: "bg-brand-600 text-white", "ida-y-vuelta": "bg-brand-600 text-white", regreso: "bg-warn text-brand-900", viajando: "bg-brand-100 text-brand-900",
};

function Chip({ trip, phase }: { trip: Trip; phase: Phase }) {
  return (
    <Link href={`/panel/salidas/${trip.id}`} title={`${phaseLabel[phase]}: ${trip.name} · ${tripStatus[trip.status]}`}
      className={`block truncate rounded px-1.5 py-0.5 text-xs ${chip[phase]} ${trip.status === "draft" ? "opacity-60" : ""} ${trip.status === "cancelled" ? "line-through opacity-60" : ""}`}>
      <span className="font-semibold">{phase === "salida" || phase === "ida-y-vuelta" ? "↗ " : phase === "regreso" ? "↙ " : ""}</span>
      <span className="sr-only">{phaseLabel[phase]}: </span>{trip.packages.destinations.name}
    </Link>
  );
}

function TripCard({ trip, seats, note }: { trip: Trip; seats: Seats; note?: string }) {
  const s = seats.get(trip.id);
  return (
    <Link href={`/panel/salidas/${trip.id}`} className="block rounded-xl border border-slate-200 bg-white p-3 text-sm transition hover:border-brand-500">
      {note && <p className="text-xs font-semibold tracking-wider text-accent-ink uppercase">{note}</p>}
      <p className="font-semibold">{trip.packages.destinations.name}</p>
      <p className="text-slate-500">{trip.name}</p>
      <p className="mt-1">{formatDate(trip.departure_date)} → {formatDate(trip.return_date)}</p>
      <p className="tabular-nums">{s?.occupied ?? 0} pasajeros · {s?.available ?? trip.capacity} libres</p>
      <p className="text-slate-500">{[trip.hotel, trip.transport].filter(Boolean).join(" · ") || "Hotel y transporte sin definir"}</p>
      <p className="mt-2"><Badge tone={trip.status === "confirmed" ? "green" : trip.status === "cancelled" ? "red" : "slate"}>{tripStatus[trip.status]}</Badge></p>
    </Link>
  );
}

const phaseOrder: Phase[] = ["salida", "ida-y-vuelta", "regreso", "viajando"];
const on = (trips: Trip[], day: string) => trips
  .flatMap((trip) => { const phase = phaseOn(trip, day); return phase ? [{ trip, phase }] : []; })
  .sort((a, b) => phaseOrder.indexOf(a.phase) - phaseOrder.indexOf(b.phase));

export default async function CalendarPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireProfile();
  const params = await searchParams;
  const view: View = params.vista && params.vista in views ? (params.vista as View) : "mes";
  const today = todayInArgentina();
  const date = params.fecha && isIsoDate(params.fecha) ? params.fecha : today;
  const { destino = "", estado = "", transporte = "", q = "" } = params;
  const { start, end } = range(view, date);

  const supabase = await createClient();
  let query = supabase.from("trips")
    .select("id, name, departure_date, return_date, status, hotel, transport, capacity, packages!inner(destination_id, destinations(name))")
    .lte("departure_date", end).gte("return_date", start).order("departure_date").limit(1000);
  if (estado in tripStatus) query = query.eq("status", estado);
  else query = query.neq("status", "cancelled");
  if (/^[0-9a-f-]{36}$/i.test(destino)) query = query.eq("packages.destination_id", destino);
  const clean = (v: string) => v.trim().replace(/[%_\\]/g, "");
  if (clean(transporte)) query = query.ilike("transport", `%${clean(transporte)}%`);
  if (clean(q)) query = query.ilike("name", `%${clean(q)}%`);
  const [result, destinations] = await Promise.all([query.returns<Trip[]>(), supabase.from("destinations").select("id, name").order("name")]);
  if (result.error || destinations.error) throw new Error("No se pudo leer el calendario.");
  const trips = result.data.map((t) => ({ ...t, status: effectiveTripStatus(t, today) }));
  const occupancy = trips.length
    ? await supabase.from("trip_occupancy").select("trip_id, occupied, available").in("trip_id", trips.map((t) => t.id)) : null;
  if (occupancy?.error) throw new Error("No se pudieron leer los cupos.");
  const seats: Seats = new Map(occupancy?.data?.map((o) => [o.trip_id, o]));

  const href = (over: Record<string, string>) =>
    `/panel/calendario?${new URLSearchParams({ vista: view, fecha: date, destino, estado, transporte, q, ...over })}`;
  const month = date.slice(0, 7);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold first-letter:uppercase">{label(view, date)}</h1>
        <div className="flex flex-wrap gap-2">
          <nav aria-label="Período" className="flex gap-1">
            <Link className="btn-ghost" href={href({ fecha: shift(view, date, -1) })} aria-label="Anterior">←</Link>
            <Link className="btn-ghost" href={href({ fecha: today })}>Hoy</Link>
            <Link className="btn-ghost" href={href({ fecha: shift(view, date, 1) })} aria-label="Siguiente">→</Link>
          </nav>
          <nav aria-label="Vista" className="flex gap-1">
            {Object.entries(views).map(([v, l]) => (
              <Link key={v} className={v === view ? "btn !py-1.5" : "btn-ghost"} aria-current={v === view ? "page" : undefined} href={href({ vista: v })}>{l}</Link>
            ))}
          </nav>
        </div>
      </header>

      <form className="flex flex-wrap gap-2" role="search">
        <input type="hidden" name="vista" value={view} /><input type="hidden" name="fecha" value={date} />
        <input className="input !w-auto min-w-0 flex-1" name="q" defaultValue={q} placeholder="Buscar salida" aria-label="Buscar salida" />
        <select className="input !w-auto" name="destino" defaultValue={destino} aria-label="Destino">
          <option value="">Todos los destinos</option>
          {destinations.data.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input !w-auto" name="estado" defaultValue={estado} aria-label="Estado">
          <option value="">Sin canceladas</option>
          {Object.entries(tripStatus).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <input className="input !w-40" name="transporte" defaultValue={transporte} placeholder="Transporte" aria-label="Transporte" />
        <button className="btn-ghost">Filtrar</button>
      </form>

      {view !== "anio" && view !== "dia" && (
        <p className="flex flex-wrap gap-2 text-xs">
          <span className={`rounded px-2 py-0.5 ${chip.salida}`}>↗ Sale</span>
          <span className={`rounded px-2 py-0.5 ${chip.viajando}`}>Viajando</span>
          <span className={`rounded px-2 py-0.5 ${chip.regreso}`}>↙ Vuelve</span>
        </p>
      )}

      {view === "mes" && (
        <>
          <div className="hidden grid-cols-7 overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid sm:gap-px">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="bg-white py-2 text-center text-xs font-semibold text-slate-500">{d}</div>)}
            {days(start, end).map((day) => (
              <div key={day} data-day={day} className={`min-h-24 min-w-0 space-y-1 p-1.5 ${day.startsWith(month) ? "bg-white" : "bg-slate-50 text-slate-400"}`}>
                <Link href={href({ vista: "dia", fecha: day })} aria-label={`Ver ${formatDate(day)}`}
                  className={`inline-grid size-6 place-items-center rounded-full text-xs hover:bg-brand-100 ${day === today ? "bg-brand-900 font-bold text-white" : ""}`}>
                  {Number(day.slice(8))}
                </Link>
                {on(trips, day).map(({ trip, phase }) => <Chip key={trip.id} trip={trip} phase={phase} />)}
              </div>
            ))}
          </div>
          {/* En celular la grilla no se lee: se muestra como agenda. */}
          <ul className="space-y-3 sm:hidden">
            {days(start, end).filter((d) => d.startsWith(month)).map((day) => {
              const moving = on(trips, day).filter((e) => e.phase !== "viajando");
              return moving.length === 0 ? null : (
                <li key={day}><p className="mb-1 text-sm font-semibold">{formatDate(day)}</p>
                  <div className="space-y-1">{moving.map(({ trip, phase }) => <Chip key={trip.id} trip={trip} phase={phase} />)}</div></li>
              );
            })}
          </ul>
        </>
      )}

      {view === "semana" && (
        <div className="grid gap-3 md:grid-cols-7 md:gap-2">
          {days(start, end).map((day) => (
            <section key={day} className="min-w-0 space-y-1.5">
              <h2 className={`text-sm font-semibold ${day === today ? "text-accent-ink" : ""}`}><Link href={href({ vista: "dia", fecha: day })}>{formatDate(day)}</Link></h2>
              {on(trips, day).map(({ trip, phase }) => <Chip key={trip.id} trip={trip} phase={phase} />)}
              {on(trips, day).length === 0 && <p className="text-xs text-slate-400">—</p>}
            </section>
          ))}
        </div>
      )}

      {view === "dia" && (
        on(trips, date).length === 0 ? <p className="card text-sm text-slate-600">No hay grupos saliendo, volviendo ni viajando este día.</p> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {on(trips, date).map(({ trip, phase }) => <li key={trip.id}><TripCard trip={trip} seats={seats} note={phaseLabel[phase]} /></li>)}
          </ul>
        )
      )}

      {view === "anio" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 12 }, (_, i) => `${date.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`).map((m) => {
            const departures = trips.filter((t) => t.departure_date.startsWith(m));
            return (
              <section key={m} className="card">
                <h2 className="font-semibold first-letter:uppercase"><Link className="hover:underline" href={href({ vista: "mes", fecha: `${m}-01` })}>{label("mes", `${m}-01`).split(" ")[0]}</Link></h2>
                <p className="text-xs text-slate-500">{departures.length} {departures.length === 1 ? "salida" : "salidas"}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {departures.map((t) => (
                    <li key={t.id}><Link className="hover:underline" href={`/panel/salidas/${t.id}`}>
                      <span className="font-medium tabular-nums">{t.departure_date.slice(8)}</span> · {t.packages.destinations.name}</Link></li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
