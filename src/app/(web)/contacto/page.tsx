import type { Metadata } from "next";
import { Section, WhatsAppButton } from "@/components/web";
import { getSite } from "@/lib/public-data";

export const metadata: Metadata = { title: "Contacto" };

export default async function Contact() {
  const site = await getSite();
  const c = site.content;
  const handle = c.instagram?.replace(/^@/, "");
  const rows = [["Dirección", c.address], ["Horarios", c.hours], ["Correo", c.email]].filter(([, v]) => v);
  return (
    <Section title="Contacto" intro="Contanos a dónde querés ir y para cuándo.">
      <div className="max-w-xl space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        {rows.length === 0 && !site.whatsapp && !handle && <p className="text-slate-600">Estamos actualizando nuestros datos de contacto.</p>}
        <dl className="space-y-2">{rows.map(([k, v]) => <div key={k}><dt className="text-sm text-slate-500">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>)}</dl>
        {handle && <p><a className="font-semibold text-brand-600 underline" href={`https://instagram.com/${encodeURIComponent(handle)}`} target="_blank" rel="noopener">Instagram @{handle}</a></p>}
        {site.whatsapp && <WhatsAppButton number={site.whatsapp} message="Hola New Travel, quiero consultar por un viaje." />}
      </div>
    </Section>
  );
}
