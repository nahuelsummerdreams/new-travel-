import Link from "next/link";
import { FavoriteButton } from "@/components/web-extras";
import { destinationInfo } from "@/lib/destination-info";
import { photoFor } from "@/lib/destinations";
import { Scene } from "@/components/scene";
import { formatDate, formatMoney } from "@/lib/format";
import type { PublicPackage, PublicTrip } from "@/lib/public-data";
import { photoUrl, whatsappLink } from "@/lib/site";

export function WhatsAppButton({ number, message, label = "Consultar por WhatsApp", className = "" }: {
  number: string | null; message: string; label?: string; className?: string;
}) {
  if (!number) return <Link href="/contacto" className={`btn-web ${className}`}>Contacto</Link>;
  return <a className={`btn-web ${className}`} href={whatsappLink(number, message)} target="_blank" rel="noopener">{label}</a>;
}

/** Los flyers ya traen texto: se muestran enteros, sin títulos encima ni recortes. */
export const isFlyer = (path?: string) => !!path?.startsWith("/flyers/");

export function Photo({ path, alt, className }: { path?: string; alt: string; className: string }) {
  // Orden: foto cargada por la agencia, foto de muestra del destino (con crédito) o ilustración propia.
  const src = path ? photoUrl(path) : photoFor(alt)?.src;
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />
    : <Scene destination={alt} className={className} />;
}

/** Portada de un paquete: una foto sin texto si la hay; el flyer solo cuando no queda otra. */
export function coverOf(p: PublicPackage) {
  return p.photo_paths.find((x) => !isFlyer(x)) ?? (photoFor(p.destination) ? undefined : p.photo_paths[0]);
}

export function PackageCard({ p, next, number, big = false }: { p: PublicPackage; next?: PublicTrip; number: string | null; big?: boolean }) {
  const cover = coverOf(p);
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-2xl ${big ? "lg:col-span-2" : ""}`}>
      <FavoriteButton name={p.destination} />
      {isFlyer(cover) ? (
        <Link href={`/paquetes/${p.id}`} className="block overflow-hidden">
          <Photo path={cover} alt={p.name} className="aspect-square w-full transition duration-700 group-hover:scale-105" />
          <h3 className="px-5 pt-4 text-2xl font-bold tracking-tight">{p.destination}</h3>
          <p className="px-5 text-sm text-slate-500">{p.name}{p.duration_days ? ` · ${p.duration_days} días` : ""}</p>
        </Link>
      ) : (
        <Link href={`/paquetes/${p.id}`} className={`relative block aspect-[4/5] overflow-hidden ${big ? "lg:aspect-auto lg:min-h-96 lg:flex-1" : ""}`}>
          <Photo path={cover} alt={p.destination} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-110" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          {p.is_offer && <span className="absolute top-4 left-4 rounded-full bg-accent px-3 py-1 text-xs font-bold text-brand-900 uppercase">Oferta</span>}
          <div className="absolute right-5 bottom-5 left-5 text-white">
            <h3 className={`font-bold tracking-tight ${big ? "text-3xl lg:text-5xl" : "text-3xl"}`}>{p.destination}</h3>
            <p className="text-sm text-white/85">{p.name}{p.duration_days ? ` · ${p.duration_days} días` : ""}</p>
          </div>
        </Link>
      )}
      <div className={`flex flex-col gap-3 p-5 text-sm ${big ? "" : "flex-1"}`}>
        {(p.description || destinationInfo[p.destination]) && <p className="line-clamp-4 text-base text-slate-700">{p.description || destinationInfo[p.destination].short}</p>}
        {next && <p><span className="text-slate-500">Próxima salida</span> <strong>{formatDate(next.departure_date)}</strong></p>}
        {p.hotel && <p className="text-slate-600">{p.hotel}</p>}
        {p.included.length > 0 && <p className="text-slate-600">Incluye {p.included.slice(0, 3).join(", ").toLowerCase()}{p.included.length > 3 ? " y más" : ""}.</p>}
        <p className="mt-auto pt-2">{p.reference_price == null ? <span className="font-semibold">Consultá precio y fechas</span> : (
          <><span className="text-slate-500">Desde</span> <span className="text-xl font-bold">{formatMoney(p.reference_price, p.currency)}</span> <span className="text-slate-500">{p.currency} por persona{p.terms?.includes("gastos de reserva") ? ", con gastos de reserva" : ""}</span></>
        )}</p>
        <WhatsAppButton number={number} message={`Hola New Travel, quiero consultar por el paquete “${p.name}” (${p.destination}).`} className="w-full" />
      </div>
    </article>
  );
}

export function PackageGrid({ packages, trips, number, empty, highlight = false }: { packages: PublicPackage[]; trips: PublicTrip[]; number: string | null; empty: string; highlight?: boolean }) {
  if (packages.length === 0) return <p className="rounded-2xl bg-white p-6 text-slate-600">{empty}</p>;
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {packages.map((p, i) => <PackageCard key={p.id} p={p} number={number} big={highlight && i === 0 && packages.length > 2} next={trips.find((t) => t.package_id === p.id && !t.sold_out)} />)}
    </div>
  );
}

export function TripList({ trips, packages, number }: { trips: PublicTrip[]; packages: PublicPackage[]; number: string | null }) {
  const byId = new Map(packages.map((p) => [p.id, p]));
  if (trips.length === 0) return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
      <p><strong className="block text-lg">Estamos preparando las próximas fechas.</strong><span className="text-slate-600">Escribinos y te avisamos apenas salgan.</span></p>
      <WhatsAppButton number={number} label="Avisame cuando salgan" message="Hola New Travel, avisame cuando publiquen las próximas fechas. Me interesa: …" />
    </div>
  );
  return (
    <ul className="divide-y divide-slate-100 rounded-3xl bg-white px-5 shadow-sm ring-1 ring-black/5">
      {trips.map((t) => {
        const p = byId.get(t.package_id);
        return (
          <li key={t.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-5">
            <p className="w-20 text-center leading-tight">
              <span className="block text-3xl font-bold tabular-nums">{t.departure_date.slice(8)}</span>
              <span className="text-xs font-semibold text-accent-ink uppercase">{formatDate(t.departure_date).split(" ").slice(2).join(" ").replace("de ", "")}</span>
            </p>
            <div className="min-w-48 flex-1">
              <p className="font-semibold"><Link className="hover:underline" href={`/paquetes/${t.package_id}`}>{p?.destination ?? t.name}</Link></p>
              <p className="text-sm text-slate-500">{t.name} · vuelve el {formatDate(t.return_date)}{t.hotel ? ` · ${t.hotel}` : ""}</p>
              <p className="mt-1 flex flex-wrap gap-2 text-xs font-semibold">
                {t.confirmed && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-brand-900">Salida confirmada</span>}
                {t.few_left && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">Últimos lugares</span>}
                {t.sold_out && <span className="rounded-full bg-slate-200 px-2 py-0.5">Completo</span>}
              </p>
            </div>
            <p className="text-right"><span className="text-lg font-bold">{formatMoney(t.price_per_passenger, t.currency)}</span><span className="block text-xs text-slate-500">{t.currency} por persona</span>{p?.terms?.includes("gastos de reserva") && <span className="block text-xs text-slate-500">con gastos de reserva</span>}</p>
            <WhatsAppButton number={number} label={t.sold_out ? "Lista de espera" : "Consultar"}
              message={`Hola New Travel, quiero consultar por la salida “${t.name}” del ${formatDate(t.departure_date)}.`} />
          </li>
        );
      })}
    </ul>
  );
}

export function Section({ title, intro, tour, children }: { title: string; intro?: string; tour?: string; children: React.ReactNode }) {
  return (
    <section data-tour={tour} className="reveal mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {intro && <p className="mt-2 max-w-xl text-slate-600">{intro}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export const priceNote = "Precios por persona en la moneda indicada, sujetos a disponibilidad y a las condiciones de cada paquete. La reserva se confirma con la agencia.";
