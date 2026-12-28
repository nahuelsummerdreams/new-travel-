import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PrintButton } from "@/components/print-button";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { paymentKind, paymentMethod, receiptCode } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Comprobante" };

type Data = {
  total_price: number; currency: Currency;
  trips: { name: string; departure_date: string };
  holder: { first_name: string; last_name: string; dni: string };
  payments: { id: string; amount: number; kind: keyof typeof paymentKind; method: keyof typeof paymentMethod; paid_on: string; receipt_number: number; voided_at: string | null }[];
};

export default async function Receipt({ params }: { params: Promise<{ id: string; pago: string }> }) {
  await requireProfile();
  const ids = z.object({ id: z.uuid(), pago: z.uuid() }).safeParse(await params);
  if (!ids.success) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("reservations")
    .select("total_price, currency, trips(name, departure_date), holder:passengers!reservations_organization_id_holder_passenger_id_fkey(first_name, last_name, dni), payments(id, amount, kind, method, paid_on, receipt_number, voided_at)")
    .eq("id", ids.data.id).maybeSingle<Data>();
  if (error) throw new Error("No se pudo leer el comprobante.");
  const payment = data?.payments.find((p) => p.id === ids.data.pago);
  if (!data || !payment) notFound();
  // Saldo al momento de este comprobante: pagos vigentes emitidos hasta él, en centavos.
  const paid = data.payments.filter((p) => !p.voided_at && p.receipt_number <= payment.receipt_number)
    .reduce((sum, p) => sum + Math.round(Number(p.amount) * 100), 0) / 100;
  const rows: [string, string][] = [
    ["Recibimos de", `${data.holder.first_name} ${data.holder.last_name} · DNI ${data.holder.dni}`],
    ["Concepto", `${paymentKind[payment.kind]} · ${data.trips.name} (${formatDate(data.trips.departure_date)})`],
    ["Medio de pago", paymentMethod[payment.method]],
    ["Precio total", formatMoney(data.total_price, data.currency)],
    ["Abonado a este comprobante", formatMoney(paid, data.currency)],
    ["Saldo pendiente", formatMoney((Math.round(Number(data.total_price) * 100) - Math.round(paid * 100)) / 100, data.currency)],
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link className="text-sm text-brand-600 hover:underline" href={`/panel/reservas/${ids.data.id}`}>← Volver a la reserva</Link>
        <PrintButton />
      </div>
      <article className="card print:border-0 print:shadow-none">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <Image src="/logo.png" alt="New Travel" width={88} height={88} priority />
          <div className="text-right">
            <p className="text-xs tracking-widest text-slate-500 uppercase">Comprobante interno</p>
            <p className="text-xl font-semibold tabular-nums">N.º {receiptCode(payment.receipt_number)}</p>
            <p className="text-sm text-slate-500">{formatDate(payment.paid_on)}</p>
          </div>
        </header>
        {payment.voided_at && <p className="my-4 rounded-lg border-2 border-red-600 p-2 text-center text-xl font-bold text-red-600">ANULADO</p>}
        <p className="py-5 text-3xl font-semibold tabular-nums">{formatMoney(payment.amount, data.currency)}</p>
        <dl className="divide-y divide-slate-100 text-sm">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right">{v}</dd></div>)}
        </dl>
        <p className="mt-6 text-xs text-slate-500">Documento interno de New Travel. No válido como factura.</p>
      </article>
    </div>
  );
}
