import type { Metadata } from "next";
import Link from "next/link";
import { MapSection } from "@/components/map-section";
import { isFlyer, Photo, Section, WhatsAppButton } from "@/components/web";
import { destinationInfo } from "@/lib/destination-info";
import { getPackages, getSite } from "@/lib/public-data";

export const metadata: Metadata = { title: "Destinos" };

export default async function Destinations() {
  const [packages, site] = await Promise.all([getPackages(), getSite()]);
  const groups = Map.groupBy(packages, (p) => p.destination);
  return (
    <>
    <Section title="Destinos" intro="Elegí a dónde querés ir.">
      {groups.size === 0 ? <p className="rounded-2xl bg-white p-6 text-slate-600">Muy pronto vas a ver acá nuestros destinos.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...groups].sort(([a], [b]) => a.localeCompare(b, "es")).map(([name, list]) => (
            <Link key={name} href={`/paquetes?destino=${encodeURIComponent(name)}`} className="group relative block aspect-[4/3] overflow-hidden rounded-3xl">
              <Photo path={list.flatMap((p) => p.photo_paths).find((x) => !isFlyer(x)) ?? list[0].photo_paths[0]} alt={name} className="h-full w-full transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <p className="absolute bottom-4 left-5 text-white"><span className="block text-2xl font-bold">{name}</span>
                <span className="text-sm text-white/80">{list.length} {list.length === 1 ? "paquete" : "paquetes"}</span></p>
            </Link>
          ))}
        </div>
      )}
    </Section>
    <Section title="Conocé cada destino">
      <div className="space-y-6">
        {[...groups.keys()].filter((n) => destinationInfo[n]).map((name) => {
          const d = destinationInfo[name];
          return (
            <article key={name} className="reveal grid overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 md:grid-cols-[2fr_3fr]">
              <div className="relative min-h-56"><Photo path={groups.get(name)!.flatMap((p) => p.photo_paths).find((x) => !isFlyer(x)) ?? groups.get(name)![0].photo_paths[0]} alt={name} className="absolute inset-0 h-full w-full" /></div>
              <div className="p-6">
                <h3 className="text-3xl font-bold tracking-tight">{name}</h3>
                <p className="mt-2 text-slate-700">{d.text}</p>
                <ul className="mt-3 flex flex-wrap gap-2">{d.highlights.map((h) => <li key={h} className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-900">{h}</li>)}</ul>
                <p className="mt-3 text-sm text-slate-500">Ideal para: {d.idealFor}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <WhatsAppButton number={site.whatsapp} message={`Hola New Travel, quiero información sobre ${name}.`} label={`Consultar por ${name}`} />
                  <Link className="btn-ghost !rounded-full" href={`/paquetes?destino=${encodeURIComponent(name)}`}>Ver paquetes</Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Section>
    <Section title="En el mapa"><MapSection packages={packages} number={site.whatsapp} /></Section>
    </>
  );
}
