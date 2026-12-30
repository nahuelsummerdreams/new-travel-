import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { requireProfile } from "@/lib/auth";
import { addDays, isIsoDate } from "@/lib/calendar";
import { formatDate, formatMoney, todayInArgentina, type Currency } from "@/lib/format";
import { paymentMethod } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mi caja del día" };

type Payment = {
  id: string; amount: number; currency: Currency; method: keyof typeof paymentMethod; receipt_number: number; voided_at: string | null;
  created_at: string; reservation_id: string; reservations: { number: number };
};

export default async function MyDay({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const profile = await requireProfile();
  const { fecha } = await searchParams;
  const today = todayInArgentina();
  const date = fecha && isIsoDate(fecha) && fecha <= today ? fecha : today;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  // Lo que esta persona registró ese día (hora argentina), no lo que figura con esa fecha de pago.
  const { data, error } = await supabase.from("payments")
    .select("id, amount, currency, method, receipt_number, voided_at, created_at, reservation_id, reservations!inner(number)")
    .eq("created_by", auth.user!.id).gte("created_at", `${date}T00:00:00-03:00`).lt("created_at", `${addDays(date, 1)}T00:00:00-03:00`)
    .order("created_at").returns<Payment[]>();
  if (error) throw new Error("No se pudieron leer tus cobros.");

  const totals = new Map<string, { currency: Currency; method: Payment["method"]; cents: number }>();
  for (const p of data.filter((x) => !x.voided_at)) {
    const key = `${p.currency}-${p.method}`;
    const t = totals.get(key) ?? { currency: p.currency, method: p.method, cents: 0 };
    t.cents += Math.round(Number(p.amount) * 100);
    totals.set(key, t);
  }
  const time = (iso: string) => new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Mi caja del día</h1>
          <p className="text-sm text-slate-500">{profile.full_name} · {formatDate(date)}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <form className="flex gap-2"><input className="input" type="date" name="fecha" defaultValue={date} max={today} aria-label="Fecha" /><button className="btn-ghost">Ver</button></form>
          <PrintButton />
        </div>
      </header>

      <section aria-label="Totales por medio de pago" className="grid gap-3 sm:grid-cols-3">
        {totals.size === 0 ? <p className="card text-sm text-slate-600 sm:col-span-3">No registraste cobros este día.</p> : [...totals.values()].map((t) => (
          <div key={t.currency + t.method} className="card !p-4"><p className="text-sm text-slate-500">{paymentMethod[t.method]} ({t.currency})</p>
            <p className="text-2xl font-bold tabular-nums">{formatMoney(t.cents / 100, t.currency)}</p></div>
        ))}
      </section>

      {data.length > 0 && (
        <ul className="card divide-y divide-slate-100 !py-1 text-sm" aria-label="Cobros">
          {data.map((p) => (
            <li key={p.id} className={`flex flex-wrap justify-between gap-2 py-2 ${p.voided_at ? "text-slate-400 line-through" : ""}`}>
              <span>{time(p.created_at)} · <Link className="text-brand-600 hover:underline" href={`/panel/reservas/${p.reservation_id}`}>Reserva N.º {p.reservations.number}</Link> · Comprobante {p.receipt_number}{p.voided_at ? " (anulado)" : ""}</span>
              <span className="tabular-nums">{paymentMethod[p.method]} · {formatMoney(p.amount, p.currency)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
