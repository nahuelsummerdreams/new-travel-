import type { Metadata } from "next";
import Link from "next/link";
import { formatDate, todayInArgentina } from "@/lib/format";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Alertas" };

const groups: Record<string, string> = {
  seguimiento: "Interesados para escribir hoy", cuota: "Cuotas vencidas", salida: "Salidas en los próximos 7 días", saldo: "Saldos de salidas próximas", pendiente: "Reservas sin seña",
  documentos: "Documentación", habitaciones: "Habitaciones", transporte: "Transporte", nueva: "Reservas de hoy", pago: "Pagos de hoy",
};

export default async function Alerts() {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("alerts");
  if (error) throw new Error("No se pudieron calcular las alertas.");
  const late = await supabase.from("installment_status").select("reservation_id, reservation_number, number, due_date")
    .eq("paid", false).lt("due_date", todayInArgentina()).neq("reservation_status", "cancelled").order("due_date").limit(200);
  if (late.error) throw new Error("No se pudieron leer las cuotas.");
  const follow = await supabase.from("leads").select("name, interest, follow_up_on").eq("status", "open").lte("follow_up_on", todayInArgentina()).order("follow_up_on").limit(100);
  if (follow.error) throw new Error("No se pudieron leer los interesados.");
  const items = [
    ...follow.data.map((l) => ({ kind: "seguimiento", title: l.name as string, detail: (l.interest as string | null) ?? "Sin viaje anotado", href: "/panel/interesados" })),
    ...late.data.map((c) => ({ kind: "cuota", title: `Cuota vencida: reserva N.º ${c.reservation_number}`, detail: `Cuota ${c.number} · venció ${formatDate(c.due_date)}`, href: `/panel/reservas/${c.reservation_id}` })),
    ...(data as { kind: string; title: string; detail: string; href: string }[]),
  ];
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
