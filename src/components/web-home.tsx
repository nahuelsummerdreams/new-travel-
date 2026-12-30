import Image from "next/image";
import { photoFor } from "@/lib/destinations";
import { WhatsAppButton } from "@/components/web";

export function TripSearch({ destinations, months, destino = "", mes = "" }: {
  destinations: string[]; months: { value: string; label: string }[]; destino?: string; mes?: string;
}) {
  return (
    <form action="/salidas" role="search" aria-label="Buscar salidas"
      className="grid gap-3 rounded-3xl bg-white p-4 text-slate-800 shadow-2xl ring-1 ring-black/5 sm:grid-cols-2 sm:items-end">
      <label className="text-xs font-bold tracking-wider text-slate-500 uppercase">¿A dónde?
        <select className="input mt-1 !text-base normal-case" name="destino" defaultValue={destino}>
          <option value="">Cualquier destino</option>{destinations.map((d) => <option key={d}>{d}</option>)}
        </select></label>
      <label className="text-xs font-bold tracking-wider text-slate-500 uppercase">¿Cuándo?
        <select className="input mt-1 !text-base normal-case" name="mes" defaultValue={mes}>
          <option value="">Cualquier mes</option>{months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select></label>
      <button className="btn-web !rounded-xl !py-3 sm:col-span-2">Buscar salidas</button>
    </form>
  );
}

// Cada respuesta describe algo que la agencia hace de verdad con este sistema: nada de promesas sin respaldo.
const worries = [
  ["“No sé qué está incluido.”", "Cada paquete detalla qué entra y qué no, antes de que señes."],
  ["“No puedo pagar todo junto.”", "Reservás con una seña y vas completando en pagos parciales."],
  ["“¿Y cómo compruebo lo que pagué?”", "Cada pago genera un comprobante numerado con tu saldo actualizado."],
  ["“¿Quedará lugar?”", "Las salidas muestran si están confirmadas, con últimos lugares o completas."],
];

const steps = [
  ["Elegí", "Mirá destinos y fechas, y escribinos por la que te interese."],
  ["Señá", "Confirmamos disponibilidad y reservamos tu lugar."],
  ["Completá", "Pagás el saldo y presentás la documentación antes de salir."],
];

const faqs = [
  ["¿Puedo reservar desde la web?", "No todavía. La web es para elegir; la reserva se confirma con la agencia."],
  ["¿Puedo reservar para toda la familia?", "Sí. Una sola reserva puede incluir a varios pasajeros, con un titular."],
  ["¿Qué documentación necesito?", "Depende del destino y de la edad de los pasajeros. Consultanos antes de señar, sobre todo si viajan menores o salís del país."],
  ["¿Los precios pueden cambiar?", "El precio publicado está sujeto a disponibilidad. El que vale es el acordado en tu reserva."],
  ["¿Y si tengo que cancelar?", "Las condiciones figuran en cada paquete. Pedilas antes de señar."],
];

export function Worries() {
  return (
    <section className="bg-brand-900 px-5 py-16 text-white">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Las dudas, antes de la valija.</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {worries.map(([q, a]) => (
            <li key={q} className="reveal rounded-3xl bg-white/10 p-5 transition-colors hover:bg-white/15"><p className="text-lg font-bold text-accent">{q}</p><p className="mt-2 text-sm text-brand-100">{a}</p></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Steps() {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {steps.map(([title, text], i) => (
        <li key={title} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
          <span className="text-4xl font-extrabold text-accent-ink">{i + 1}</span>
          <h3 className="mt-2 text-xl font-bold">{title}</h3><p className="mt-1 text-slate-600">{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function Faq() {
  return (
    <div className="divide-y divide-slate-100 rounded-3xl bg-white px-6 shadow-sm ring-1 ring-black/5">
      {faqs.map(([q, a]) => (
        <details key={q} className="group py-4">
          <summary className="flex cursor-pointer list-none justify-between gap-4 font-semibold">{q}<span aria-hidden className="text-accent-ink transition group-open:rotate-45">+</span></summary>
          <p className="mt-2 text-slate-600">{a}</p>
        </details>
      ))}
    </div>
  );
}

/** Se ve solo mientras no haya paquetes publicados. Sin precios ni fechas: es una invitación a consultar. */
export function Examples({ number }: { number: string | null }) {
  const cards = [
    ["Florianópolis", "Mar turquesa y días para no mirar el reloj."], ["Camboriú", "Playa de día, ciudad de noche."],
    ["Bariloche", "Lagos, bosque y montaña."], ["Carlos Paz", "Sierras y agua cerca de casa."], ["San Bernardo", "La costa de siempre."],
  ];
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(([name, hook], i) => {
        const photo = photoFor(name)!;
        return (
          <article key={name} className={`group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl p-5 text-white ${i === 0 ? "sm:col-span-2" : ""}`}>
            <Image src={photo.src} alt={photo.place} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="-z-20 object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <h3 className="text-3xl font-bold tracking-tight">{name}</h3>
            <p className="text-white/85">{hook}</p>
            <WhatsAppButton number={number} label="Consultar fechas" message={`Hola New Travel, quiero saber las próximas fechas a ${name}.`} className="mt-3 w-fit !py-2" />
            {photo.license && <p className="mt-2 text-[11px] text-white/60">Foto: {photo.author} · {photo.place}</p>}
          </article>
        );
      })}
      <div className="flex flex-col justify-center rounded-3xl bg-brand-900 p-6 text-white sm:col-span-2 lg:col-span-3">
        <h3 className="text-2xl font-bold">¿Pensabas en otro lugar?</h3>
        <p className="mt-2 text-brand-100">Contanos a dónde querés ir y con quién.</p>
        <WhatsAppButton number={number} label="Contar mi idea" message="Hola New Travel, quiero viajar a otro destino. Les cuento:" className="mt-4 w-fit" />
      </div>
    </div>
  );
}

const services = [
  ["🧳", "Viajes grupales", "Salidas con fecha, cupo y coordinación. Viajás acompañado y con todo organizado de antemano."],
  ["🏨", "Paquetes turísticos", "Cada paquete detalla transporte, alojamiento, comidas y qué no está incluido, antes de que señes."],
  ["💬", "Asesoramiento por WhatsApp", "Contanos cuándo, a dónde y con quién viajás, y te respondemos con las opciones que hay."],
  ["💳", "Seña y pagos parciales", "Reservás tu lugar con una seña y completás el saldo en pagos antes de viajar."],
  ["🧾", "Tu reserva al día", "Recibís un código de reserva y un comprobante por cada pago, con tu saldo actualizado."],
  ["📋", "Documentación y habitaciones", "Te indicamos qué papeles presentar y ordenamos con quién compartís habitación."],
];

export function Services() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map(([icon, title, text]) => (
        <li key={title} className="rounded-3xl border-t-4 border-accent bg-white p-6 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
          <span aria-hidden className="mb-3 grid size-12 place-items-center rounded-2xl bg-brand-100 text-2xl">{icon}</span>
          <h3 className="text-xl font-bold">{title}</h3><p className="mt-2 text-slate-600">{text}</p>
        </li>
      ))}
    </ul>
  );
}
