import type { Metadata } from "next";
import Link from "next/link";
import { Section, TripList, WhatsAppButton } from "@/components/web";
import { TripSearch } from "@/components/web-home";
import { getPackages, getSite, getTrips } from "@/lib/public-data";
import { searchOptions } from "@/lib/search-options";

export const metadata: Metadata = { title: "Próximas salidas" };

export default async function Departures({ searchParams }: { searchParams: Promise<{ destino?: string; mes?: string }> }) {
  const { destino = "", mes = "" } = await searchParams;
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  const byId = new Map(packages.map((p) => [p.id, p.destination]));
  const shown = trips.filter((t) => (!destino || byId.get(t.package_id) === destino) && (!mes || t.departure_date.startsWith(mes)));
  const filtered = !!(destino || mes);
  return (
    <Section title="Próximas salidas" intro="Ordenadas por fecha.">
      <div className="mb-6"><TripSearch {...searchOptions(packages, trips)} destino={destino} mes={mes} /></div>
      {filtered && shown.length === 0 ? (
        <div className="rounded-2xl bg-white p-6">
          <p>No hay salidas publicadas con esa combinación.</p>
          <p className="mt-3 flex flex-wrap items-center gap-4">
            <WhatsAppButton number={site.whatsapp} message={`Hola New Travel, busco viajar${destino ? ` a ${destino}` : ""}${mes ? ` en ${mes}` : ""}.`} label="Pedir esa fecha" />
            <Link className="font-semibold text-brand-600 underline" href="/salidas">Ver todas</Link>
          </p>
        </div>
      ) : <TripList trips={shown} packages={packages} number={site.whatsapp} />}
    </Section>
  );
}
