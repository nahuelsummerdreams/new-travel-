import type { Metadata } from "next";
import Link from "next/link";
import { Field, Select } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { isIsoDate } from "@/lib/calendar";
import { cashKind, type CashRow } from "@/lib/cash";
import { formatDate, formatMoney, todayInArgentina } from "@/lib/format";
import { paymentMethod } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";
import { addMovement, voidMovement } from "./actions";

export const metadata: Metadata = { title: "Caja" };

export default async function Cash({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const today = todayInArgentina();
  const from = params.desde && isIsoDate(params.desde) ? params.desde : `${today.slice(0, 7)}-01`;
  const to = params.hasta && isIsoDate(params.hasta) ? params.hasta : today;
  const supabase = await createClient();
  const [totals, book] = await Promise.all([
    supabase.rpc("cash_totals", { p_from: from, p_to: to }),
    supabase.from("cash_book").select("*").gte("moved_on", from).lte("moved_on", to)
      .order("moved_on", { ascending: false }).order("created_at", { ascending: false }).limit(500).returns<CashRow[]>(),
  ]);
  if (totals.error || book.error) throw new Error("No se pudo leer la caja.");
  const money = totals.data as { currency: "ARS" | "USD"; inflow: string; outflow: string; balance: string }[];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-semibold">Caja</h1>
      <form className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Desde<input className="input" type="date" name="desde" defaultValue={from} /></label>
        <label className="text-sm">Hasta<input className="input" type="date" name="hasta" defaultValue={to} /></label>
        <button className="btn-ghost">Ver</button>
        <a className="btn-ghost" href={`/panel/reportes/exportar?que=caja&tipo=xlsx&desde=${from}&hasta=${to}`}>Excel</a>
      </form>
      {money.map((m) => (
        <dl key={m.currency} className="grid gap-3 sm:grid-cols-3">
          {([["Entró", m.inflow], ["Salió", m.outflow], ["Saldo acumulado", m.balance]] as const).map(([k, v]) => (
            <div key={k} className="card"><dt className="text-sm text-slate-500">{k} ({m.currency})</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(v, m.currency)}</dd></div>
          ))}
        </dl>
      ))}

      <ActionForm action={addMovement} className="card grid gap-3 sm:grid-cols-3">
        <h2 className="col-span-full font-semibold">Nuevo movimiento</h2>
        <Select name="kind" label="Tipo" value="" options={{ "": "Elegí", income: cashKind.income, expense: cashKind.expense, refund: cashKind.refund, adjustment_in: cashKind.adjustment_in, adjustment_out: cashKind.adjustment_out }} />
        <Field name="concept" label="Concepto" required />
        <Field name="amount" label="Importe" inputMode="decimal" required />
        <Select name="currency" label="Moneda" value="ARS" options={{ ARS: "Pesos", USD: "Dólares" }} />
        <Select name="method" label="Medio" value="" options={{ "": "Elegí", ...paymentMethod }} />
        <Field name="moved_on" label="Fecha" type="date" value={today} required />
        <Field name="reservation" label="N.º de reserva (devoluciones)" inputMode="numeric" />
        <div className="col-span-full"><SubmitButton>Registrar movimiento</SubmitButton></div>
      </ActionForm>

      <section className="card overflow-x-auto">
        {book.data.length === 0 ? <p className="text-sm text-slate-500">Sin movimientos en el período.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500 uppercase"><tr><th className="py-2">Fecha</th><th>Concepto</th><th>Medio</th><th className="text-right">Importe</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {book.data.map((r) => (
                <tr key={r.id} className={r.voided_at ? "text-slate-400" : ""}>
                  <td className="py-2 pr-3 whitespace-nowrap">{formatDate(r.moved_on)}</td>
                  <td>{r.reservation_id ? <Link className="hover:underline" href={`/panel/reservas/${r.reservation_id}`}>{r.concept}</Link> : r.concept}
                    <span className="block text-xs text-slate-500">{cashKind[r.kind]}{r.void_reason ? ` · Anulado: ${r.void_reason}` : ""}</span></td>
                  <td>{paymentMethod[r.method]}</td>
                  <td className={`text-right whitespace-nowrap tabular-nums ${r.voided_at ? "line-through" : Number(r.signed) < 0 ? "text-red-700" : "text-brand-600"}`}>{formatMoney(r.signed, r.currency)}</td>
                  <td className="pl-3 text-right">{r.source === "cash" && !r.voided_at && (
                    <details><summary className="cursor-pointer text-xs text-red-700">Anular</summary>
                      <ActionForm action={voidMovement} className="mt-1 flex gap-1"><input type="hidden" name="id" value={r.id} />
                        <input className="input !w-32" name="reason" placeholder="Motivo" aria-label="Motivo de anulación" required />
                        <SubmitButton className="btn-ghost">OK</SubmitButton></ActionForm></details>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="text-sm text-slate-500">Los pagos de pasajeros se anulan desde su reserva.</p>
    </div>
  );
}
