import Link from "next/link";
import { days } from "@/lib/calendar";
import { tripStatus, type TripStatus } from "@/lib/catalog";
import { bar } from "@/lib/dashboard";
import { formatDate } from "@/lib/format";

export type ScheduleTrip = { id: string; label: string; name: string; departure_date: string; return_date: string; status: TripStatus; capacity: number; occupied: number };

const color: Record<TripStatus, string> = {
  draft: "bg-slate-300 text-slate-800", preparing: "bg-accent text-brand-900", confirmed: "bg-brand-500 text-white",
  in_progress: "bg-brand-900 text-white", finished: "bg-slate-200 text-slate-600", cancelled: "bg-red-100 text-red-800",
};
const legend: TripStatus[] = ["confirmed", "preparing", "in_progress", "draft", "finished"];
export const shortDate = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

/** Mes completo: cada salida ocupa sus días. `start` y `end` son el primero y el último del mes. */
export function MonthSchedule({ start, end, today, trips, activities = [], isAdmin }: {
  start: string; end: string; today: string; trips: ScheduleTrip[]; isAdmin: boolean;
  activities?: { trip_id: string; activity_date: string; title: string }[];
}) {
  const month = days(start, end);
  const weekend = (d: string) => [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay());
  const letter = (d: string) => ["D", "L", "M", "M", "J", "V", "S"][new Date(`${d}T00:00:00Z`).getUTCDay()];
  const columns = { gridTemplateColumns: `repeat(${month.length}, minmax(0, 1fr))` };

  return (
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
            <p className="p-6 text-center text-sm text-slate-600">No hay salidas en este mes. {isAdmin ? "Cargá una y aparece acá sola." : "Cuando un socio cargue una, aparece acá."}</p>
          ) : (
            <ul>
              {trips.map((t) => {
                const pos = bar(start, month.length, t.departure_date, t.return_date)!;
                return (
                  <li key={t.id} className="flex border-b border-slate-100 last:border-0">
                    <Link href={`/panel/salidas/${t.id}`} className="sticky left-0 z-10 w-44 shrink-0 bg-white px-3 py-2 text-sm hover:text-brand-600">
                      <span className="block truncate font-semibold">{t.label}</span>
                      <span className="block text-xs text-slate-500 tabular-nums">{t.occupied}/{t.capacity} pasajeros</span>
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
                      {activities.filter((a) => a.trip_id === t.id && month.includes(a.activity_date)).map((a, i) => (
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
  );
}
