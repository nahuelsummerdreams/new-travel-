import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Alertas" };

const groups: Record<string, string> = {
  salida: "Salidas en los próximos 7 días", saldo: "Saldos de salidas próximas", pendiente: "Reservas sin seña",
  documentos: "Documentación", habitaciones: "Habitaciones", transporte: "Transporte", nueva: "Reservas de hoy", pago: "Pagos de hoy",
};

export default async function Alerts() {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("alerts");
  if (error) throw new Error("No se pudieron calcular las alertas.");
  const items = data as { kind: string; title: string; detail: string; href: string }[];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Alertas</h1>
      {items.length === 0 ? <p className="card text-sm text-slate-600">No hay nada pendiente.</p> : Object.entries(groups).map(([kind, title]) => {
        const list = items.filter((i) => i.kind === kind);
        return list.length === 0 ? null : (
          <section key={kind}>
            <h2 className="mb-1 text-sm font-semibold text-slate-500">{title}</h2>
            <ul className="card divide-y divide-slate-100 !py-1 text-sm">
              {list.map((i, n) => <li key={n} className="flex flex-wrap justify-between gap-2 py-2"><Link className="font-medium text-brand-600 hover:underline" href={i.href}>{i.title}</Link><span className="text-slate-500">{i.detail}</span></li>)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
