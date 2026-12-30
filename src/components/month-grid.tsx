import Link from "next/link";
import { days, lanes, range, weekSegment } from "@/lib/calendar";
import { tripStatus } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { statusColor, type ScheduleTrip } from "@/components/month-schedule";

const hour = (t?: string | null) => (t ? t.slice(0, 5) : "");

/** Mes completo como almanaque. Cada día tiene dos casilleros: se termina en el primero y se ingresa en el segundo. */
export function MonthGrid({ start, today, trips, isAdmin }: { start: string; today: string; trips: ScheduleTrip[]; isAdmin: boolean }) {
  const month = start.slice(0, 7);
  const grid = range("mes", start);
  const moves = days(grid.start, grid.end).filter((d) => d.startsWith(month)).flatMap((day) => [
    ...trips.filter((t) => t.return_date === day).map((t) => ({ day, out: false, t, time: hour(t.return_time) })),
    ...trips.filter((t) => t.departure_date === day).map((t) => ({ day, out: true, t, time: hour(t.departure_time) })),
  ]);

  const all = days(grid.start, grid.end);
  const weeks = Array.from({ length: all.length / 7 }, (_, i) => all.slice(i * 7, i * 7 + 7));
  const placed = lanes(trips);
  const short = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

  return (
    <div className="space-y-3">
      <section className="card !p-0 overflow-hidden" aria-label="Mes completo">
        <div className="grid grid-cols-7 bg-brand-900 text-center text-xs font-bold text-white">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        {weeks.map((week) => {
          const here = placed.flatMap(({ trip, lane }) => {
            const seg = weekSegment(week[0], trip.departure_date, trip.return_date);
            return seg ? [{ trip, lane, seg }] : [];
          });
          // Renglones de esta semana, sin huecos entre medio.
          const used = [...new Set(here.map((h) => h.lane))].sort((a, b) => a - b);
          return (
            <div key={week[0]} className="relative border-t border-slate-200">
              {/* Fondo: cada día con sus dos casilleros. */}
              <div aria-hidden className="absolute inset-0 grid grid-cols-7">
                {week.map((day) => (
                  <div key={day} className={`grid grid-cols-2 border-l border-slate-200 first:border-l-0 ${day.startsWith(month) ? "" : "bg-slate-50"}`}>
                    <span /><span className="border-l border-dashed border-slate-200" />
                  </div>
                ))}
              </div>
              <div className="relative grid grid-cols-7">
                {week.map((day) => (
                  <div key={day} data-day={day} className="px-1 pt-1">
                    <span className={`inline-grid size-6 place-items-center rounded-full text-xs font-bold ${day === today ? "bg-accent text-brand-900" : day.startsWith(month) ? "bg-white" : "text-slate-300"}`}>{Number(day.slice(8))}</span>
                  </div>
                ))}
              </div>
              <div className="relative grid min-h-14 content-start gap-1 py-1 sm:min-h-20" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
                {here.map(({ trip, lane, seg }) => {
                  const out = hour(trip.departure_time), back = hour(trip.return_time);
                  return (
                    <Link key={trip.id} href={`/panel/salidas/${trip.id}`}
                      aria-label={`${trip.label}: ingresa ${short(trip.departure_date)}, termina ${short(trip.return_date)}`}
                      title={`${trip.name} · ${tripStatus[trip.status]}\nIngresa ${formatDate(trip.departure_date)} ${out}\nTermina ${formatDate(trip.return_date)} ${back}`}
                      className={`flex h-6 min-w-0 items-center gap-1 overflow-hidden text-[10px] font-bold shadow-sm transition hover:brightness-110 sm:h-8 sm:text-xs ${statusColor[trip.status]} ${seg.starts ? "ml-0.5 rounded-l-full" : ""} ${seg.ends ? "mr-0.5 rounded-r-full" : ""}`}
                      style={{ gridColumn: `${seg.colStart} / ${seg.colEnd}`, gridRow: used.indexOf(lane) + 1 }}>
                      {seg.starts && <span aria-hidden className="ml-0.5 shrink-0 rounded-full bg-accent px-1 leading-5 text-brand-900 sm:px-2">↗<span className="max-md:hidden"> Ingresa {out}</span></span>}
                      <span className="min-w-0 flex-1 truncate px-0.5">{trip.label}</span>
                      {seg.ends && <span aria-hidden className="mr-0.5 shrink-0 rounded-full bg-white px-1 leading-5 text-brand-900 sm:px-2">↙<span className="max-md:hidden"> Termina {back}</span></span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
        <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><i className="inline-block rounded-full bg-accent px-1.5 font-bold text-brand-900 not-italic">↗</i>Ingresa: segundo casillero del día</span>
          <span className="flex items-center gap-1.5"><i className="inline-block rounded-full border border-slate-300 bg-white px-1.5 font-bold text-brand-900 not-italic">↙</i>Termina: primer casillero del día</span>
          <span className="flex items-center gap-1.5"><i className="inline-block h-2 w-8 rounded-full bg-brand-500" />El viaje completo</span>
        </p>
      </section>

      {trips.length === 0 ? (
        <p className="card text-center text-sm text-slate-600">No hay salidas en este mes. {isAdmin ? "Cargá una y aparece acá sola." : "Cuando un socio cargue una, aparece acá."}</p>
      ) : (
        <section className="card !py-2" aria-label="Ingresos y finales del mes">
          <h3 className="py-1 text-sm font-bold">Ingresos y finales del mes</h3>
          <ul className="divide-y divide-slate-100">
            {moves.map(({ day, out, t, time }) => (
              <li key={`${t.id}-${out}`}>
                <Link href={`/panel/salidas/${t.id}`} className="flex items-center gap-3 py-2 text-sm hover:text-brand-600">
                  <span className="w-10 shrink-0 text-center text-lg font-bold tabular-nums">{day.slice(8)}</span>
                  <span className={`w-20 shrink-0 rounded-full px-2 py-1 text-center text-xs font-bold ${out ? "bg-accent text-brand-900" : "bg-brand-900 text-white"}`}>{out ? "↗ Ingresa" : "↙ Termina"}</span>
                  <span className="min-w-0 flex-1"><strong className="block truncate">{t.label}</strong><span className="block truncate text-xs text-slate-500">{t.occupied}/{t.capacity} pasajeros · {tripStatus[t.status]}</span></span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums">{time ? `${time} h` : "sin horario"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
