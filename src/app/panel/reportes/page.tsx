import type { Metadata } from "next";
import Link from "next/link";
import { BarChart } from "@/components/bar-chart";
import { PrintButton } from "@/components/print-button";
import { requireAdmin } from "@/lib/auth";
import { isIsoDate, label } from "@/lib/calendar";
import { tripStatus, type TripStatus } from "@/lib/catalog";
import { formatDate, formatMoney, todayInArgentina, type Currency } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reportes" };

type Report = {
  passengers_registered: number; reservations: number;
  money: { currency: Currency; sold: string; collected: string; pending: string }[];
  monthly_reservations: { month: string; value: number }[];
  monthly_sales: { currency: Currency; month: string; value: string }[];
  monthly_collections: { currency: Currency; month: string; value: string }[];
  by_destination: { destination: string; value: number }[];
  trips: { id: string; name: string; destination: string; departure_date: string; status: TripStatus; capacity: number; occupied: number }[];
};

const monthLabel = (m: string) => {
  const [name] = label("mes", `${m}-01`).split(" ");
  return `${name.slice(0, 3)} ${m.slice(2, 4)}`;
};

export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const today = todayInArgentina();
  const from = params.desde && isIsoDate(params.desde) ? params.desde : `${today.slice(0, 4)}-01-01`;
  const to = params.hasta && isIsoDate(params.hasta) ? params.hasta : `${Number(today.slice(0, 4)) + 1}-12-31`;
  const destination = /^[0-9a-f-]{36}$/i.test(params.destino ?? "") ? params.destino! : "";
  const status = params.estado && params.estado in tripStatus ? params.estado : "";

  const supabase = await createClient();
  const [report, destinations] = await Promise.all([
    supabase.rpc("report_summary", { p_from: from, p_to: to, p_destination: destination || null, p_status: status || null }),
    supabase.from("destinations").select("id, name").order("name"),
  ]);
  if (report.error || destinations.error) throw new Error("No se pudieron calcular los reportes.");
  const r = report.data as Report;
  const finished = r.trips.filter((t) => t.status === "finished").length;
  const upcoming = r.trips.filter((t) => t.departure_date >= today && t.status !== "cancelled").length;
  const series = (rows: Report["monthly_sales"], currency: Currency) =>
    rows.filter((m) => m.currency === currency).map((m) => ({ label: monthLabel(m.month), value: Number(m.value), display: formatMoney(m.value, currency) }));

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Reportes</h1>
        <PrintButton />
      </header>
      <form className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-sm">Desde<input className="input" type="date" name="desde" defaultValue={from} /></label>
        <label className="text-sm">Hasta<input className="input" type="date" name="hasta" defaultValue={to} /></label>
        <select className="input !w-auto" name="destino" defaultValue={destination} aria-label="Destino">
          <option value="">Todos los destinos</option>{destinations.data.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input !w-auto" name="estado" defaultValue={status} aria-label="Estado del viaje">
          <option value="">Todos los estados</option>{Object.entries(tripStatus).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn-ghost">Aplicar</button>
      </form>
      <section className="card flex flex-wrap items-center gap-x-6 gap-y-2 text-sm print:hidden" aria-label="Descargas">
        <h2 className="font-semibold">Descargar</h2>
        {([["pagos", "Pagos del período"], ["saldos", "Saldos pendientes"], ["reservas", "Reservas del período"], ["caja", "Libro de caja"]] as const).map(([key, title]) => (
          <span key={key}>{title}: {(["xlsx", "pdf", "csv"] as const).map((t) => (
            <a key={t} className="ml-1 text-brand-600 uppercase underline" aria-label={`${title} en ${t}`} href={`/panel/reportes/exportar?que=${key}&tipo=${t}&desde=${from}&hasta=${to}`}>{t}</a>
          ))}</span>
        ))}
      </section>
      <p className="text-sm text-slate-500">Del {formatDate(from)} al {formatDate(to)}. Ventas y reservas según la fecha de reserva; cobros según la fecha de pago; salidas según la fecha de partida. “Cobrado” es todo el dinero ingresado, incluso de reservas luego canceladas.</p>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Pasajeros registrados", r.passengers_registered], ["Reservas", r.reservations], ["Salidas próximas", upcoming], ["Salidas finalizadas", finished]].map(([k, v]) => (
          <div key={k} className="card"><dt className="text-sm text-slate-500">{k}</dt><dd className="mt-1 text-3xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      {r.money.map((m) => (
        <dl key={m.currency} className="grid gap-4 sm:grid-cols-3">
          {([["Vendido", m.sold], ["Cobrado", m.collected], ["Pendiente", m.pending]] as const).map(([k, v]) => (
            <div key={k} className="card"><dt className="text-sm text-slate-500">{k} ({m.currency})</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(v, m.currency)}</dd></div>
          ))}
        </dl>
      ))}

      <div className="grid gap-4 lg:grid-cols-2">
        {(["ARS", "USD"] as const).filter((c) => r.money.some((m) => m.currency === c)).flatMap((c) => [
          <BarChart key={`v${c}`} title={`Ventas mensuales (${c})`} data={series(r.monthly_sales, c)} />,
          <BarChart key={`c${c}`} title={`Cobros mensuales (${c})`} data={series(r.monthly_collections, c)} />,
        ])}
        <BarChart title="Reservas por mes" data={r.monthly_reservations.map((m) => ({ label: monthLabel(m.month), value: m.value, display: String(m.value) }))} />
        <BarChart title="Pasajeros por destino" data={r.by_destination.map((d) => ({ label: d.destination, value: d.value, display: String(d.value) }))} />
      </div>

      <section className="card overflow-x-auto">
        <h2 className="font-semibold">Ocupación por salida</h2>
        {r.trips.length === 0 ? <p className="mt-2 text-sm text-slate-500">No hay salidas en el período.</p> : (
          <table className="mt-2 w-full text-left text-sm">
            <thead className="text-xs text-slate-500 uppercase"><tr><th className="py-2">Salida</th><th>Fecha</th><th>Estado</th><th className="text-right">Ocupación</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {r.trips.map((t) => (
                <tr key={t.id}>
                  <td className="py-2"><Link className="text-brand-600 hover:underline" href={`/panel/salidas/${t.id}`}>{t.name}</Link></td>
                  <td>{formatDate(t.departure_date)}</td><td>{tripStatus[t.status]}</td>
                  <td className="text-right tabular-nums">{t.occupied}/{t.capacity} · {Math.round((t.occupied / t.capacity) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
