import type { Metadata } from "next";
import { PackageGrid, Section } from "@/components/web";
import { getPackages, getSite, getTrips } from "@/lib/public-data";

export const metadata: Metadata = { title: "Ofertas" };

export default async function Offers() {
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  return (
    <Section title="Ofertas">
      <PackageGrid packages={packages.filter((p) => p.is_offer)} trips={trips} number={site.whatsapp} empty="Hoy no hay ofertas publicadas. Mirá las próximas salidas o consultanos." />
    </Section>
  );
}
