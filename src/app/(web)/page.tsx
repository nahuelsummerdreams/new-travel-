import Image from "next/image";
import Link from "next/link";
import { PackageGrid, Section, TripList, WhatsAppButton } from "@/components/web";
import { MapSection } from "@/components/map-section";
import { TripBuilder } from "@/components/trip-builder";
import { TripFinder } from "@/components/trip-finder";
import { photoFor } from "@/lib/destinations";
import { photoUrl } from "@/lib/site";
import { Examples, Faq, Services, Steps, TripSearch, Worries } from "@/components/web-home";
import { getPackages, getSite, getTrips } from "@/lib/public-data";
import { searchOptions } from "@/lib/search-options";

export default async function Home() {
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  const featured = packages.filter((p) => p.featured);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Image src="/fotos/lancha.jpg" alt="Lancha sobre mar turquesa frente a una cueva rodeada de vegetación" fill priority sizes="100vw"
          className="kenburns -z-20 object-cover object-[center_55%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-black/80 via-black/35 to-transparent" />
        <div className="rise mx-auto flex min-h-[82vh] w-full max-w-6xl flex-col justify-end px-5 py-10 text-white">
          <p className="text-sm font-semibold tracking-[0.3em] uppercase">Nuevas experiencias</p>
          <h1 className="mt-3 max-w-3xl text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl">{site.content.hero_title || (trips.length ? "Tu próximo viaje ya tiene fecha." : "Tu próximo viaje empieza acá.")}</h1>
          <p className="mt-4 mb-8 max-w-xl text-lg text-white/85">{site.content.hero_subtitle || "Elegí el destino, mirá las salidas y viajá en grupo."}</p>
          <TripSearch {...searchOptions(packages, trips)} />
        </div>
      </section>
      <div className="reveal mx-auto max-w-6xl px-5 pt-14">
        <TripFinder number={site.whatsapp} withTrips={searchOptions(packages, trips).destinations} />
      </div>
      <Section title={packages.length === 0 ? "A dónde podés ir" : featured.length ? "Destacados" : "Destinos para elegir"}>
        {packages.length === 0 ? <Examples number={site.whatsapp} />
          : <PackageGrid packages={(featured.length ? featured : packages)} trips={trips} number={site.whatsapp} empty="" highlight />}
        {packages.length > 0 && <p className="mt-5"><Link className="font-semibold text-brand-600 underline" href="/paquetes">Ver todos los paquetes</Link></p>}
      </Section>
      {packages.length > 0 && (
        <Section title="Armá tu viaje en 4 toques" intro="Elegí y mirá cómo queda. Te respondemos con las opciones reales.">
          <TripBuilder number={site.whatsapp} places={[...new Map(packages.map((p) => [p.destination, { name: p.destination, photo: p.photo_paths[0] ? photoUrl(p.photo_paths[0]) : photoFor(p.destination)?.src }])).values()]} />
        </Section>
      )}
      <Section title="¿Dónde queda cada destino?" intro="Tocá un punto del mapa y conocelo."><MapSection packages={packages} number={site.whatsapp} /></Section>
      <section className="reveal mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 md:grid-cols-2">
        <div className="group relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-2xl md:aspect-square">
          <Image src="/fotos/playa.jpg" alt="Playa de arena dorada con palmeras y montañas al fondo" fill sizes="(max-width: 768px) 100vw, 560px" className="object-cover transition duration-700 group-hover:scale-105" />
        </div>
        <div>
          <p className="text-xs font-bold tracking-[0.3em] text-accent-ink uppercase">Viajar en grupo</p>
          <h2 className="mt-3 text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl">Vos armá la valija.<br />Del resto hablamos.</h2>
          <p className="mt-4 max-w-md text-lg text-slate-600">Contanos a dónde querés ir, cuándo y con quién. Te respondemos con las opciones y lo que incluye cada una.</p>
          <WhatsAppButton number={site.whatsapp} message="Hola New Travel, quiero armar un viaje." label="Hablar por WhatsApp" className="mt-6" />
        </div>
      </section>
      <Section title="Próximas salidas" intro="Fechas abiertas para sumarte.">
        <TripList trips={trips.slice(0, 5)} packages={packages} number={site.whatsapp} />
        {trips.length > 5 && <p className="mt-4"><Link className="font-semibold text-brand-600 underline" href="/salidas">Ver todas las salidas</Link></p>}
      </Section>
      <Section title="Qué hacemos por vos"><Services /></Section>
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
