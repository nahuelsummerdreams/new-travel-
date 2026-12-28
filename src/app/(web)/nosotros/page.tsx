import type { Metadata } from "next";
import { Section, WhatsAppButton } from "@/components/web";
import { getSite } from "@/lib/public-data";

export const metadata: Metadata = { title: "Nosotros" };

export default async function About() {
  const site = await getSite();
  return (
    <Section title="Nosotros">
      <div className="max-w-2xl space-y-6">
        <p className="text-xl whitespace-pre-line text-slate-700">{site.content.about || "New Travel organiza viajes grupales y paquetes turísticos. Nuevas experiencias, con alguien que responde."}</p>
        <WhatsAppButton number={site.whatsapp} message="Hola New Travel, quiero conocer sus viajes." />
      </div>
    </Section>
  );
}
