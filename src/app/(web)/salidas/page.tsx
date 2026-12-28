import type { Metadata } from "next";
import { Section, TripList } from "@/components/web";
import { getPackages, getSite, getTrips } from "@/lib/public-data";

export const metadata: Metadata = { title: "Próximas salidas" };

export default async function Departures() {
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  return <Section title="Próximas salidas" intro="Ordenadas por fecha."><TripList trips={trips} packages={packages} number={site.whatsapp} /></Section>;
}
