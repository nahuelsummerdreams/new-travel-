import Link from "next/link";
import { PackageGrid, Photo, Section, TripList, WhatsAppButton } from "@/components/web";
import { getPackages, getSite, getTrips } from "@/lib/public-data";

export default async function Home() {
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  const hero = packages.find((p) => p.featured && p.photo_paths.length) ?? packages.find((p) => p.photo_paths.length);
  const featured = packages.filter((p) => p.featured);

  return (
    <>
      <section className="relative isolate flex min-h-[70vh] items-end overflow-hidden">
        <Photo path={hero?.photo_paths[0]} alt={hero ? hero.destination : ""} className="absolute inset-0 -z-20 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="mx-auto w-full max-w-6xl px-5 py-14 text-white">
          <p className="text-sm font-semibold tracking-[0.3em] uppercase">Nuevas experiencias</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl">{site.content.hero_title || "Tu próximo viaje ya tiene fecha."}</h1>
          <p className="mt-4 max-w-xl text-lg text-white/85">{site.content.hero_subtitle || "Elegí el destino, mirá las salidas y viajá en grupo."}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/salidas" className="btn-web">Ver próximas salidas</Link>
            {site.whatsapp && <WhatsAppButton number={site.whatsapp} message="Hola New Travel, quiero consultar por un viaje." label="Hablar con un asesor" className="!bg-white" />}
          </div>
        </div>
      </section>
      <Section title="Próximas salidas" intro="Fechas abiertas para sumarte.">
        <TripList trips={trips.slice(0, 5)} packages={packages} number={site.whatsapp} />
        {trips.length > 5 && <p className="mt-4"><Link className="font-semibold text-brand-600 underline" href="/salidas">Ver todas las salidas</Link></p>}
      </Section>
      <Section title={featured.length ? "Destacados" : "Paquetes"}>
        <PackageGrid packages={(featured.length ? featured : packages).slice(0, 6)} trips={trips} number={site.whatsapp} empty="Muy pronto vas a ver acá nuestros paquetes." />
      </Section>
    </>
  );
}
