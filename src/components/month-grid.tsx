import Link from "next/link";
import { days, range } from "@/lib/calendar";
import { tripStatus } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { statusColor, type ScheduleTrip } from "@/components/month-schedule";

/** Mes completo en forma de almanaque: cada día muestra los viajes que están en curso. */
export function MonthGrid({ start, today, trips }: { start: string; today: string; trips: ScheduleTrip[] }) {
  const month = start.slice(0, 7);
  const grid = range("mes", start);
  return (
    <section className="card !p-0 overflow-hidden" aria-label="Mes completo">
      <div className="grid grid-cols-7 bg-brand-900 text-center text-xs font-bold text-white">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="py-2">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-px bg-slate-200">
        {days(grid.start, grid.end).map((day) => {
          const inMonth = day.startsWith(month);
          const here = inMonth ? trips.filter((t) => day >= t.departure_date && day <= t.return_date) : [];
          return (
            <div key={day} data-day={day} className={`min-h-16 min-w-0 space-y-1 p-1 sm:min-h-24 sm:p-1.5 ${inMonth ? "bg-white" : "bg-slate-50 text-slate-300"}`}>
              <span className={`inline-grid size-6 place-items-center rounded-full text-xs font-bold ${day === today ? "bg-accent text-brand-900" : ""}`}>{Number(day.slice(8))}</span>
              {here.map((t) => {
                const leaves = day === t.departure_date, returns = day === t.return_date;
                return (
                  <Link key={t.id} href={`/panel/salidas/${t.id}`} title={`${t.name}: ${formatDate(t.departure_date)} al ${formatDate(t.return_date)} · ${tripStatus[t.status]}`}
                    className={`block h-2 truncate text-[11px] leading-5 font-semibold transition hover:brightness-110 sm:h-5 sm:px-1 ${statusColor[t.status]} ${leaves ? "rounded-l-full" : ""} ${returns ? "rounded-r-full" : ""}`}>
                    {/* El nombre va el día que sale y cada lunes, para no repetirlo en todas las celdas. */}
                    <span className={leaves || day === grid.start || new Date(`${day}T00:00:00Z`).getUTCDay() === 1 ? "max-sm:sr-only" : "sr-only"}>{t.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
