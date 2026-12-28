import Link from "next/link";
import { PackageGrid, Photo, Section, TripList, WhatsAppButton } from "@/components/web";
import { HeroScene } from "@/components/scene";
import { Examples, Faq, Steps, TripSearch, Worries } from "@/components/web-home";
import { getPackages, getSite, getTrips } from "@/lib/public-data";
import { searchOptions } from "@/lib/search-options";

export default async function Home() {
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  const hero = packages.find((p) => p.featured && p.photo_paths.length) ?? packages.find((p) => p.photo_paths.length);
  const featured = packages.filter((p) => p.featured);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        {hero ? <Photo path={hero.photo_paths[0]} alt={hero.destination} className="absolute inset-0 -z-20 h-full w-full" />
          : <HeroScene className="absolute inset-0 -z-20 h-full w-full" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
        <div className="mx-auto flex min-h-[78vh] w-full max-w-6xl flex-col justify-end px-5 py-10 text-white">
          <p className="text-sm font-semibold tracking-[0.3em] uppercase">Nuevas experiencias</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl">{site.content.hero_title || "Tu próximo viaje ya tiene fecha."}</h1>
          <p className="mt-4 mb-8 max-w-xl text-lg text-white/85">{site.content.hero_subtitle || "Elegí el destino, mirá las salidas y viajá en grupo."}</p>
          <TripSearch {...searchOptions(packages, trips)} />
        </div>
      </section>
      <Section title={packages.length === 0 ? "A dónde podés ir" : featured.length ? "Destacados" : "Destinos para elegir"}>
        {packages.length === 0 ? <Examples number={site.whatsapp} />
          : <PackageGrid packages={(featured.length ? featured : packages).slice(0, 6)} trips={trips} number={site.whatsapp} empty="" />}
        {packages.length > 0 && <p className="mt-5"><Link className="font-semibold text-brand-600 underline" href="/paquetes">Ver todos los paquetes</Link></p>}
      </Section>
      <Section title="Próximas salidas" intro="Fechas abiertas para sumarte.">
        <TripList trips={trips.slice(0, 5)} packages={packages} number={site.whatsapp} />
        {trips.length > 5 && <p className="mt-4"><Link className="font-semibold text-brand-600 underline" href="/salidas">Ver todas las salidas</Link></p>}
      </Section>
      <Worries />
      <Section title="Reservar es simple"><Steps /></Section>
      <Section title="Preguntas frecuentes"><Faq /></Section>
      <section className="mx-auto mb-16 max-w-6xl px-5">
        <div className="rounded-[2rem] bg-gradient-to-br from-brand-500 to-brand-900 px-6 py-12 text-center text-white">
          <h2 className="text-3xl font-bold sm:text-4xl">¿Ya sabés con quién vas?</h2>
          <p className="mx-auto mt-2 max-w-md text-brand-100">Decinos destino, fecha aproximada y cuántos son. Nosotros armamos la respuesta.</p>
          <WhatsAppButton number={site.whatsapp} message="Hola New Travel, quiero viajar. Destino: … Fecha: … Somos: …" label="Contar mi viaje" className="mt-6" />
        </div>
      </section>
    </>
  );
}
