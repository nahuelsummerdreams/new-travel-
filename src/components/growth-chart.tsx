"use client";

import { useState } from "react";
import { compare, metrics, type Metric, type Month } from "@/lib/growth";
import { formatMoney } from "@/lib/format";

const monthName = (m: string) => new Intl.DateTimeFormat("es-AR", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));

export function GrowthChart({ series }: { series: Month[] }) {
  const [metric, setMetric] = useState<Metric>("sales_ars");
  const [size, setSize] = useState(6);
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const data = compare(series, metric, size);
  const { currency } = metrics[metric];
  const show = (v: number) => (currency ? formatMoney(v, currency) : String(v));
  const max = Math.max(1, ...data.points.flatMap((p) => [p.value, p.previous]));
  const empty = data.total === 0 && data.before === 0;
  const point = data.points[active ?? data.points.length - 1];
  // Las monedas en dólares solo se ofrecen si hubo movimientos.
  const dollars = (["sales_usd", "collected_usd"] as const).filter((k) => series.some((m) => Number(m[k]) > 0));
  const options: Metric[] = ["sales_ars", "collected_ars", "reservations", "passengers", ...dollars];
  const chip = (on: boolean) => (on ? "btn !py-1.5" : "btn-ghost");

  return (
    <section className="card" aria-label="Crecimiento">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold">Cómo viene creciendo la agencia</h2>
          <p className="text-sm text-slate-500">Últimos {size} meses contra los {size} anteriores. Tocá un indicador para ver el detalle.</p></div>
        <div className="flex gap-1" role="group" aria-label="Período">
          {[3, 6, 12].map((n) => <button key={n} type="button" className={chip(size === n)} aria-pressed={size === n} onClick={() => { setSize(n); setActive(null); }}>{n} meses</button>)}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Métrica">
        {options.map((k) => {
          const c = compare(series, k, size);
          const top = Math.max(1, ...c.points.map((p) => p.value));
          const cur = metrics[k].currency;
          return (
            <button key={k} type="button" aria-pressed={metric === k} onClick={() => setMetric(k)}
              className={`min-w-0 rounded-xl border p-3 text-left transition hover:border-brand-500 ${metric === k ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-slate-200"}`}>
              <span className="block text-sm text-slate-500">{metrics[k].label}</span>
              <span className="block truncate text-base font-bold tracking-tight tabular-nums sm:text-xl">{cur ? formatMoney(c.total, cur).replace(/,00$/, "") : c.total}</span>
              <span className={`block text-xs font-semibold ${c.change === null ? "text-slate-500" : c.change >= 0 ? "text-brand-600" : "text-red-700"}`}>
                {c.change === null ? "Sin base para comparar" : `${c.change >= 0 ? "▲" : "▼"} ${Math.abs(c.change)}%`}</span>
              <span aria-hidden className="mt-2 flex h-9 items-end gap-0.5 border-b border-slate-200">
                {c.points.map((p, i) => <span key={p.month} className={`min-w-0 flex-1 rounded-t-sm ${i === c.points.length - 1 ? "bg-brand-500" : "bg-brand-500/40"}`} style={{ height: `${(p.value / top) * 100}%` }} />)}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-5 flex flex-wrap items-baseline gap-3 border-t border-slate-100 pt-4">
        <span className="w-full text-sm font-semibold text-slate-500">{metrics[metric].label} · mes a mes</span>
        <span className="text-3xl font-semibold tabular-nums">{show(data.total)}</span>
        {data.change === null ? <span className="text-sm text-slate-500">Sin datos del período anterior para comparar</span>
          : <span className={`rounded-full px-2 py-0.5 text-sm font-semibold ${data.change >= 0 ? "bg-brand-100 text-brand-900" : "bg-red-100 text-red-800"}`}>
              {data.change >= 0 ? "▲" : "▼"} {Math.abs(data.change)}% vs. {size} meses anteriores</span>}
      </p>

      {empty ? <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Todavía no hay movimientos. El gráfico se completa solo a medida que carguen reservas y pagos.</p> : asTable ? (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th>Mes</th><th className="text-right">Actual</th><th className="text-right">Anterior</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{data.points.map((p) => (
            <tr key={p.month}><td className="py-1">{monthName(p.month)}</td><td className="text-right tabular-nums">{show(p.value)}</td><td className="text-right tabular-nums text-slate-500">{show(p.previous)}</td></tr>
          ))}</tbody>
        </table>
      ) : (
        <>
          <div className="mt-4 flex h-44 items-end gap-2 border-b border-slate-200" onMouseLeave={() => setActive(null)}>
            {data.points.map((p, i) => (
              <button key={p.month} type="button" onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
                aria-label={`${monthName(p.month)}: ${show(p.value)}; ${monthName(p.previousMonth)}: ${show(p.previous)}`}
                className={`flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 rounded-t ${active === i ? "bg-brand-50" : ""}`}>
                <span className="w-1/3 max-w-5 rounded-t bg-slate-300 transition-all duration-500" style={{ height: `${(p.previous / max) * 100}%` }} />
                <span className="w-1/3 max-w-5 rounded-t bg-brand-500 transition-all duration-500" style={{ height: `${(p.value / max) * 100}%` }} />
              </button>
            ))}
          </div>
          <div aria-hidden className="mt-1 flex gap-2 text-center text-xs text-slate-500">
            {data.points.map((p) => <span key={p.month} className="min-w-0 flex-1 truncate">{monthName(p.month).split(" ")[0]}</span>)}
          </div>
          <p role="status" className="mt-3 text-sm"><span className="mr-1 inline-block size-2 rounded-full bg-brand-500" />{monthName(point.month)}: <strong>{show(point.value)}</strong>
            <span className="mr-1 ml-4 inline-block size-2 rounded-full bg-slate-300" />{monthName(point.previousMonth)}: {show(point.previous)}</p>
        </>
      )}
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
        <span>El mes en curso todavía no terminó.</span>
        {!empty && <button type="button" className="text-brand-600 underline" onClick={() => setAsTable(!asTable)}>{asTable ? "Ver gráfico" : "Ver como tabla"}</button>}
      </div>
    </section>
  );
}
