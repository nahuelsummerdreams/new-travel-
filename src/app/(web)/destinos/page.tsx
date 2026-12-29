import type { Metadata } from "next";
import Link from "next/link";
import { MapSection } from "@/components/map-section";
import { Photo, Section } from "@/components/web";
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
              <Photo path={list.find((p) => p.photo_paths.length)?.photo_paths[0]} alt={name} className="h-full w-full transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <p className="absolute bottom-4 left-5 text-white"><span className="block text-2xl font-bold">{name}</span>
                <span className="text-sm text-white/80">{list.length} {list.length === 1 ? "paquete" : "paquetes"}</span></p>
            </Link>
          ))}
        </div>
      )}
    </Section>
    <Section title="En el mapa"><MapSection packages={packages} number={site.whatsapp} /></Section>
    </>
  );
}
