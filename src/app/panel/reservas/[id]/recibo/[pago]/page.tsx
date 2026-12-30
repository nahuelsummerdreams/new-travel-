import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PrintButton } from "@/components/print-button";
import { SendReceipt } from "@/components/send-receipt";
import { requireProfile } from "@/lib/auth";
import { loadReceipt } from "@/lib/receipt-data";
import { toWhatsApp } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Comprobante" };

export default async function Receipt({ params, searchParams }: { params: Promise<{ id: string; pago: string }>; searchParams: Promise<{ alta?: string }> }) {
  await requireProfile();
  const ids = z.object({ id: z.guid(), pago: z.guid() }).safeParse(await params);
  if (!ids.success) notFound();
  const receipt = await loadReceipt(ids.data.id, ids.data.pago);
  if (!receipt) notFound();
  const created = (await searchParams).alta === "1";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link className="text-sm text-brand-600 hover:underline" href={`/panel/reservas/${ids.data.id}`}>← Volver a la reserva</Link>
        <PrintButton />
      </div>
      {created && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 print:hidden">Reserva {receipt.code} creada y seña registrada. Ya podés enviarle el recibo.</p>}
      <div className="print:hidden"><SendReceipt url={`/panel/reservas/${ids.data.id}/recibo/${ids.data.pago}/pdf`} fileName={`recibo-${receipt.number}.pdf`} phone={toWhatsApp(receipt.phone)} message={receipt.message} /></div>
      <article className="card print:border-0 print:shadow-none">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <Image src="/logo.png" alt="New Travel" width={88} height={88} priority />
          <div className="text-right">
            <p className="text-xs tracking-widest text-slate-500 uppercase">Comprobante interno</p>
            <p className="text-xl font-semibold tabular-nums">N.º {receipt.number}</p>
            <p className="text-sm text-slate-500">{receipt.date}</p>
          </div>
        </header>
        {receipt.voided && <p className="my-4 rounded-lg border-2 border-red-600 p-2 text-center text-xl font-bold text-red-600">ANULADO</p>}
        <p className="py-5 text-3xl font-semibold tabular-nums">{receipt.amount}</p>
        <dl className="divide-y divide-slate-100 text-sm">
          {receipt.rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right">{v}</dd></div>)}
        </dl>
        <p className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-brand-900 p-4 text-white"><span className="text-sm font-bold text-accent uppercase">Saldo pendiente</span><strong className="text-2xl tabular-nums">{receipt.balance}</strong></p>
        <p className="mt-6 text-xs text-slate-500">Documento interno de New Travel. No válido como factura.</p>
      </article>
    </div>
  );
}
