import Link from "next/link";
import { days, range } from "@/lib/calendar";
import { tripStatus } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { statusColor, type ScheduleTrip } from "@/components/month-schedule";

const hour = (t?: string | null) => (t ? t.slice(0, 5) : "");

/** Mes completo como almanaque. Cada día tiene dos casilleros: quién sale y quién ingresa. */
export function MonthGrid({ start, today, trips, isAdmin }: { start: string; today: string; trips: ScheduleTrip[]; isAdmin: boolean }) {
  const month = start.slice(0, 7);
  const grid = range("mes", start);
  const moves = days(grid.start, grid.end).filter((d) => d.startsWith(month)).flatMap((day) => [
    ...trips.filter((t) => t.departure_date === day).map((t) => ({ day, out: true, t, time: hour(t.departure_time) })),
    ...trips.filter((t) => t.return_date === day).map((t) => ({ day, out: false, t, time: hour(t.return_time) })),
  ]);

  const slot = (day: string, out: boolean) => {
    const list = trips.filter((t) => (out ? t.departure_date : t.return_date) === day);
    return (
      <div className={`min-h-6 space-y-0.5 rounded-md sm:min-h-8 ${list.length ? "" : "border border-dashed border-slate-200"}`} data-slot={out ? "sale" : "ingresa"}>
        {list.map((t) => {
          const time = hour(out ? t.departure_time : t.return_time);
          return (
            <Link key={t.id} href={`/panel/salidas/${t.id}`} aria-label={`${out ? "Sale" : "Ingresa"} ${t.label}, ${formatDate(day)}`}
              title={`${out ? "Sale" : "Ingresa"}: ${t.name}${time ? ` a las ${time}` : ""}`}
              className={`block truncate rounded-md px-0.5 text-[10px] leading-5 font-bold transition hover:brightness-110 sm:px-1.5 sm:text-[11px] sm:leading-4 sm:py-1 ${out ? "bg-accent text-brand-900" : "bg-brand-900 text-white"}`}>
              <span aria-hidden>{out ? "↗" : "↙"}</span> <span className="sm:hidden">{t.label.slice(0, 3)}</span><span className="max-sm:hidden">{t.label}{time && <span className="block font-medium opacity-80">{out ? "Sale" : "Ingresa"} {time}</span>}</span>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <section className="card !p-0 overflow-hidden" aria-label="Mes completo">
        <div className="grid grid-cols-7 bg-brand-900 text-center text-xs font-bold text-white">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-px bg-slate-200">
          {days(grid.start, grid.end).map((day) => {
            const inMonth = day.startsWith(month);
            const travelling = inMonth ? trips.filter((t) => day > t.departure_date && day < t.return_date) : [];
            return (
              <div key={day} data-day={day} className={`flex min-w-0 flex-col gap-0.5 p-0.5 sm:p-1.5 ${inMonth ? "bg-white" : "bg-slate-50 text-slate-300"}`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`inline-grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${day === today ? "bg-accent text-brand-900" : ""}`}>{Number(day.slice(8))}</span>
                  <span className="flex min-w-0 gap-0.5">{travelling.map((t) => <i key={t.id} title={`En viaje: ${t.name}`} className={`block size-1.5 rounded-full ${statusColor[t.status].split(" ")[0]}`} />)}</span>
                </div>
                {inMonth && <>{slot(day, true)}{slot(day, false)}</>}
              </div>
            );
          })}
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><i className="inline-block rounded bg-accent px-1.5 font-bold text-brand-900 not-italic">↗</i>Primer casillero: sale</span>
          <span className="flex items-center gap-1.5"><i className="inline-block rounded bg-brand-900 px-1.5 font-bold text-white not-italic">↙</i>Segundo casillero: ingresa</span>
          <span className="flex items-center gap-1.5"><i className="inline-block size-1.5 rounded-full bg-brand-500" />Grupo en viaje</span>
        </p>
      </section>

      {trips.length === 0 ? (
        <p className="card text-center text-sm text-slate-600">No hay salidas en este mes. {isAdmin ? "Cargá una y aparece acá sola." : "Cuando un socio cargue una, aparece acá."}</p>
      ) : (
        <section className="card !py-2" aria-label="Salidas e ingresos del mes">
          <h3 className="py-1 text-sm font-bold">Salidas e ingresos del mes</h3>
          <ul className="divide-y divide-slate-100">
            {moves.map(({ day, out, t, time }) => (
              <li key={`${t.id}-${out}`}>
                <Link href={`/panel/salidas/${t.id}`} className="flex items-center gap-3 py-2 text-sm hover:text-brand-600">
                  <span className="w-10 shrink-0 text-center text-lg font-bold tabular-nums">{day.slice(8)}</span>
                  <span className={`w-20 shrink-0 rounded-full px-2 py-1 text-center text-xs font-bold ${out ? "bg-accent text-brand-900" : "bg-brand-900 text-white"}`}>{out ? "↗ Sale" : "↙ Ingresa"}</span>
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
