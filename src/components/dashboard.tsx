import Link from "next/link";
import { bar, type Change } from "@/lib/dashboard";
import { addDays } from "@/lib/calendar";
import { formatDate } from "@/lib/format";

export function Kpi({ label, value, delta, versus, href, goodWhenDown = false }: {
  label: string; value: string; delta?: Change; versus?: string; href: string; goodWhenDown?: boolean;
}) {
  const good = delta ? delta.up !== goodWhenDown : true;
  return (
    <Link href={href} className="card block !p-4 transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
      {versus && <p className={`mt-1 text-xs font-semibold ${delta ? (good ? "text-brand-600" : "text-red-700") : "text-slate-500"}`}>
        {delta ? `${delta.up ? "▲" : "▼"} ${delta.pct}% vs. ${versus}` : `Sin datos de ${versus}`}</p>}
    </Link>
  );
}

export function WeekChart({ title, days, format }: { title: string; days: { date: string; value: number }[]; format: (v: number) => string }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const letter = (date: string) => ["D", "L", "M", "M", "J", "V", "S"][new Date(`${date}T00:00:00Z`).getUTCDay()];
  return (
    <section className="card" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {days.every((d) => d.value === 0) && <p className="mt-1 text-sm text-slate-500">Sin movimientos en estos días.</p>}
      <ul className="mt-4 flex h-44 items-end gap-3">
        {days.map((d, i) => (
          <li key={d.date} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${formatDate(d.date)}: ${format(d.value)}`}>
            <span className="pointer-events-none absolute -top-2 z-10 rounded-md bg-brand-900 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition group-hover:opacity-100">{format(d.value)}</span>
            <span aria-hidden className={`w-full max-w-9 rounded-md transition-all group-hover:bg-brand-600 ${i === 6 ? "bg-brand-500" : "bg-brand-100"}`} style={{ height: `${Math.max(4, (d.value / max) * 85)}%` }} />
            <span className="text-xs text-slate-500">{letter(d.date)}<span className="sr-only">: {format(d.value)}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const dot: Record<string, string> = { seguimiento: "bg-accent", cuota: "bg-red-600", saldo: "bg-red-600", salida: "bg-accent", documentos: "bg-accent", habitaciones: "bg-accent", transporte: "bg-accent", pendiente: "bg-accent", nueva: "bg-brand-500", pago: "bg-brand-500" };

export function AlertList({ items }: { items: { kind: string; title: string; detail: string; href: string }[] }) {
  return (
    <section className="card" aria-label="Alertas">
      <div className="flex items-center justify-between"><h2 className="font-semibold">Alertas</h2>
        <Link className="text-xs font-semibold text-brand-600 hover:underline" href="/panel/alertas">Ver todas ({items.length})</Link></div>
      {items.length === 0 ? <p className="mt-3 text-sm text-slate-500">No hay nada pendiente.</p> : (
        <ul className="mt-3 space-y-3">
          {items.slice(0, 5).map((a, i) => (
            <li key={i}><Link href={a.href} className="flex gap-3 rounded-lg p-1 hover:bg-slate-50">
              <span aria-hidden className={`mt-1 size-3 shrink-0 rounded-full ${dot[a.kind] ?? "bg-slate-400"}`} />
              <span className="min-w-0 text-sm"><strong className="block truncate">{a.title}</strong><span className="block truncate text-slate-500">{a.detail}</span></span>
            </Link></li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type TimelineTrip = { id: string; name: string; departure_date: string; return_date: string; capacity: number; occupied: number; confirmed: boolean };

/** Cronograma: cada salida ocupa sus días dentro de las próximas semanas. */
export function Timeline({ today, trips, days = 60, isAdmin }: { today: string; trips: TimelineTrip[]; days?: number; isAdmin: boolean }) {
  const marks = [0, 15, 30, 45].map((n) => ({ left: (n / days) * 100, label: formatDate(addDays(today, n)).replace(/ de \d{4}$/, "") }));
  const rows = trips.map((t) => ({ t, pos: bar(today, days, t.departure_date, t.return_date) })).filter((r) => r.pos);
  return (
    <section className="card" aria-label="Cronograma de salidas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Cronograma de salidas <span className="text-sm font-normal text-slate-500">· próximos {days} días</span></h2>
        <Link className="text-xs font-semibold text-brand-600 hover:underline" href="/panel/cronograma">Ver cronograma</Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No hay salidas en este período. {isAdmin
          ? <Link className="font-semibold text-brand-600 underline" href="/panel/salidas/nueva">Cargar una salida</Link> : "Las carga un socio."}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <div className="min-w-[36rem]">
            <div className="relative ml-44 h-5 text-xs text-slate-500">{marks.map((m) => <span key={m.label} className="absolute" style={{ left: `${m.left}%` }}>{m.label}</span>)}</div>
            <ul>
              {rows.map(({ t, pos }) => (
                <li key={t.id} className="flex items-center border-t border-slate-100 py-1.5">
                  <Link href={`/panel/salidas/${t.id}`} className="w-44 shrink-0 truncate pr-3 text-sm font-medium hover:text-brand-600">{t.name}
                    <span className="block text-xs font-normal text-slate-500">{t.occupied}/{t.capacity} pasajeros</span></Link>
                  <div className="relative h-7 flex-1 rounded bg-[repeating-linear-gradient(90deg,transparent,transparent_calc(25%-1px),#e2e8f0_calc(25%-1px),#e2e8f0_25%)]">
                    <Link href={`/panel/salidas/${t.id}`} title={`${t.name}: ${formatDate(t.departure_date)} al ${formatDate(t.return_date)}`}
                      className={`absolute top-1 h-5 truncate rounded-full px-2 text-xs leading-5 font-semibold whitespace-nowrap text-white transition hover:brightness-110 ${t.confirmed ? "bg-brand-500" : "bg-accent !text-brand-900"}`}
                      style={{ left: `${pos!.left}%`, width: `${pos!.width}%`, minWidth: "0.75rem" }}>
                      {pos!.width > 9 ? `${t.departure_date.slice(8)}/${t.departure_date.slice(5, 7)}` : ""}<span className="sr-only">{t.name}</span></Link>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex gap-4 text-xs text-slate-500"><span><span className="mr-1 inline-block size-2 rounded-full bg-brand-500" />Confirmada</span><span><span className="mr-1 inline-block size-2 rounded-full bg-accent" />En preparación</span></p>
          </div>
        </div>
      )}
    </section>
  );
}
