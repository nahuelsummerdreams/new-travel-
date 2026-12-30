import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { requireProfile } from "@/lib/auth";
import { formatDate, todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { toWhatsApp } from "@/lib/whatsapp";
import { addLead, updateLead } from "./actions";

export const metadata: Metadata = { title: "Interesados" };

const statusLabel = { open: "Por seguir", won: "Compró", lost: "No sigue" } as const;
type Status = keyof typeof statusLabel;
type Lead = { id: string; name: string; phone: string | null; interest: string | null; notes: string | null; follow_up_on: string | null; status: Status };

export default async function Leads({ searchParams }: { searchParams: Promise<{ ver?: string; interes?: string }> }) {
  await requireProfile();
  const { ver, interes = "" } = await searchParams;
  const view: Status = ver && ver in statusLabel ? (ver as Status) : "open";
  const today = todayInArgentina();
  const supabase = await createClient();
  const { data, error } = await supabase.from("leads").select("id, name, phone, interest, notes, follow_up_on, status")
    .eq("status", view).order("follow_up_on", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }).limit(200)
    .returns<Lead[]>();
  if (error) throw new Error("No se pudieron leer los interesados.");

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Interesados</h1>
        <p className="text-sm text-slate-500">Quien consultó y todavía no compró. Anotalo y volvé a escribirle.</p>
      </header>

      <ActionForm action={addLead} className="card grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Nombre *</span><input className="input" name="name" required /></label>
        <label className="block"><span className="label">Teléfono</span><input className="input" name="phone" inputMode="tel" /></label>
        <label className="block"><span className="label">Qué viaje le interesa</span><input className="input" name="interest" defaultValue={interes.slice(0, 160)} /></label>
        <label className="block"><span className="label">Volver a escribirle el</span><input className="input" type="date" name="follow_up_on" min={today} /></label>
        <label className="block sm:col-span-2"><span className="label">Nota</span><input className="input" name="notes" placeholder="Ej.: viajan 3, preguntó por habitación triple" /></label>
        <div className="sm:col-span-2"><SubmitButton>Anotar interesado</SubmitButton></div>
      </ActionForm>

      <nav aria-label="Estado" className="flex gap-1">
        {Object.entries(statusLabel).map(([v, l]) => (
          <Link key={v} href={`/panel/interesados?ver=${v}`} className={v === view ? "btn !py-1.5" : "btn-ghost"}>{l}</Link>
        ))}
      </nav>

      {data.length === 0 ? <p className="card text-sm text-slate-600">No hay nadie en esta lista.</p> : (
        <ul className="space-y-3">
          {data.map((l) => {
            const wa = toWhatsApp(l.phone);
            const due = view === "open" && l.follow_up_on && l.follow_up_on <= today;
            const text = `Hola ${l.name.split(" ")[0]}, te escribimos de New Travel${l.interest ? ` por tu consulta sobre ${l.interest}` : ""}. ¿Seguís con ganas de viajar?`;
            return (
              <li key={l.id} className={`card !p-4 ${due ? "!border-accent" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{l.name} {due && <Badge tone="orange">Escribirle hoy</Badge>}</p>
                    <p className="text-sm text-slate-500">{[l.interest, l.phone].filter(Boolean).join(" · ") || "Sin datos de viaje ni teléfono"}</p>
                    {l.follow_up_on && <p className="text-sm text-slate-500">Seguimiento: {formatDate(l.follow_up_on)}</p>}
                    {l.notes && <p className="mt-1 text-sm">{l.notes}</p>}
                  </div>
                  {wa && <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}>Escribir por WhatsApp</a>}
                </div>
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-brand-600">Actualizar {l.name}</summary>
                  <ActionForm action={updateLead} className="mt-2 grid gap-2 sm:grid-cols-3">
                    <input type="hidden" name="id" value={l.id} />
                    <label className="block"><span className="label">Estado</span>
                      <select className="input" name="status" defaultValue={l.status}>{Object.entries(statusLabel).map(([v, s]) => <option key={v} value={v}>{s}</option>)}</select></label>
                    <label className="block"><span className="label">Próximo contacto</span><input className="input" type="date" name="follow_up_on" defaultValue={l.follow_up_on ?? ""} /></label>
                    <label className="block"><span className="label">Nota</span><input className="input" name="notes" defaultValue={l.notes ?? ""} /></label>
                    <div className="sm:col-span-3"><SubmitButton>Guardar cambios</SubmitButton></div>
                  </ActionForm>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
