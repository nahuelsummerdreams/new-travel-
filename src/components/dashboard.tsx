import Link from "next/link";
import type { Change } from "@/lib/dashboard";
import { formatDate } from "@/lib/format";

export function Kpi({ label, value, delta, versus, href, goodWhenDown = false }: {
  label: string; value: string; delta?: Change; versus?: string; href: string; goodWhenDown?: boolean;
}) {
  const good = delta ? delta.up !== goodWhenDown : true;
  return (
    <Link href={href} className="card block min-w-0 !p-3 sm:!p-4 transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 truncate text-lg font-bold tracking-tight tabular-nums sm:text-2xl">{value.replace(/,00$/, "")}</p>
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
