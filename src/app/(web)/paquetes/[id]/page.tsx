import { DestinationVideo } from "@/components/destination-video";
import { destinationInfo } from "@/lib/destination-info";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Estimator } from "@/components/estimator";
import { Photo, TripList, WhatsAppButton, priceNote, isFlyer, coverOf } from "@/components/web";
import { formatMoney } from "@/lib/format";
import { getPackages, getSite, getTrips } from "@/lib/public-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = (await getPackages()).find((x) => x.id === id);
  return { title: p ? `${p.destination} · ${p.name}` : "Paquete" };
}

export default async function PackagePage({ params }: Props) {
  const { id } = await params;
  const [site, packages, trips] = await Promise.all([getSite(), getPackages(), getTrips()]);
  const p = packages.find((x) => x.id === id);
  if (!p) notFound();
  const cover = coverOf(p);
  const facts = [["Duración", p.duration_days ? `${p.duration_days} días` : null], ["Transporte", p.transport], ["Hotel", p.hotel], ["Comidas", p.meal_plan]].filter(([, v]) => v);

  return (
    <article>
      <section className={`relative isolate flex items-end overflow-hidden ${isFlyer(cover) ? "" : "min-h-[50vh]"}`}>
        {isFlyer(cover)
          ? <div className="absolute inset-0 -z-20 bg-brand-900" />
          : <Photo path={cover} alt={p.destination} className="absolute inset-0 -z-20 h-full w-full" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 to-transparent" />
        <div className="mx-auto w-full max-w-6xl px-5 py-10 text-white">
          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">{p.destination}</h1>
          <p className="mt-2 text-lg text-white/85">{p.name}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-8">
          {p.destination === "Camboriú" && <DestinationVideo src="/videos/camboriu.mp4" poster="/videos/camboriu.jpg" label="Camboriú desde el aire" className="mx-auto w-full max-w-sm" />}
          {p.photo_paths.filter(isFlyer).map((path) => <Photo key={path} path={path} alt={`Flyer de ${p.name}`} className="mx-auto w-full max-w-xl rounded-3xl shadow-lg" />)}
          {p.description && <p className="text-lg whitespace-pre-line text-slate-700">{p.description}</p>}
          {destinationInfo[p.destination] && (
            <section>
              <h2 className="text-xl font-bold">Sobre {p.destination}</h2>
              <p className="mt-2 text-slate-700">{destinationInfo[p.destination].text}</p>
              <ul className="mt-3 flex flex-wrap gap-2">{destinationInfo[p.destination].highlights.map((h) => <li key={h} className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-900">{h}</li>)}</ul>
            </section>
          )}
          {p.photo_paths.filter((x) => !isFlyer(x)).length > 1 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {p.photo_paths.filter((x) => !isFlyer(x)).slice(1).map((path) => <Photo key={path} path={path} alt={p.destination} className="aspect-square w-full rounded-2xl" />)}
            </div>
          )}
          <div className="grid gap-6 sm:grid-cols-2">
            {([["Incluye", p.included, "✓"], ["No incluye", p.excluded, "–"]] as const).map(([title, items, mark]) => items.length > 0 && (
              <section key={title}><h2 className="text-xl font-bold">{title}</h2>
                <ul className="mt-2 space-y-1 text-slate-700">{items.map((i) => <li key={i} className="flex gap-2"><span aria-hidden className="text-accent">{mark}</span>{i}</li>)}</ul></section>
            ))}
          </div>
          <section><h2 className="mb-3 text-xl font-bold">Fechas</h2><TripList trips={trips.filter((t) => t.package_id === p.id)} packages={packages} number={site.whatsapp} /></section>
          <section className="text-sm text-slate-600"><h2 className="font-bold text-slate-800">Condiciones</h2>
            {p.terms && <p className="mt-1 whitespace-pre-line">{p.terms}</p>}<p className="mt-1">{priceNote}</p></section>
        </div>
        <aside className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 lg:sticky lg:top-24">
          <p>{p.reference_price == null ? <span className="text-xl font-bold">Precio a consultar</span> : (
            <><span className="block text-sm text-slate-500">Desde</span><span className="text-3xl font-bold">{formatMoney(p.reference_price, p.currency)}</span><span className="block text-sm text-slate-500">{p.currency} por persona{p.terms?.includes("gastos de reserva") ? ", con gastos de reserva" : ""}</span></>
          )}</p>
          {p.reference_price != null && <Estimator price={p.reference_price} currency={p.currency} number={site.whatsapp} name={p.name} />}
          <dl className="space-y-1 text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
          <WhatsAppButton number={site.whatsapp} message={`Hola New Travel, quiero consultar por el paquete “${p.name}” (${p.destination}).`} className="w-full" />
          <Link className="block text-center text-sm text-brand-600 underline" href="/paquetes">Ver otros paquetes</Link>
        </aside>
      </div>
    </article>
  );
}
