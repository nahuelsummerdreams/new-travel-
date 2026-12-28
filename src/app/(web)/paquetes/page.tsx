import type { Metadata } from "next";
import Link from "next/link";
import { PackageGrid, Section } from "@/components/web";
import { getPackages, getSite, getTrips } from "@/lib/public-data";

export const metadata: Metadata = { title: "Paquetes" };

export default async function Packages({ searchParams }: { searchParams: Promise<{ destino?: string }> }) {
  const { destino } = await searchParams;
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  const shown = destino ? packages.filter((p) => p.destination === destino) : packages;
  return (
    <Section title={destino && shown.length ? `Paquetes a ${destino}` : "Paquetes"}>
      {destino && <p className="mb-5"><Link className="font-semibold text-brand-600 underline" href="/paquetes">Ver todos los destinos</Link></p>}
      <PackageGrid packages={shown} trips={trips} number={site.whatsapp} empty="No hay paquetes publicados para mostrar." />
    </Section>
  );
}
