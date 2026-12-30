import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatMoney, todayInArgentina, type Currency } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Consulta rápida" };

type Trip = {
  id: string; name: string; departure_date: string; return_date: string; price_per_passenger: number; currency: Currency; capacity: number;
  hotel: string | null; transport: string | null; status: "preparing" | "confirmed";
  packages: { name: string; meal_plan: string | null; destinations: { name: string } };
};

export default async function QuickQuote({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireProfile();
  const { q = "" } = await searchParams;
  const supabase = await createClient();
  const result = await supabase.from("trips")
    .select("id, name, departure_date, return_date, price_per_passenger, currency, capacity, hotel, transport, status, packages!inner(name, meal_plan, destinations(name))")
    .in("status", ["preparing", "confirmed"]).gte("departure_date", todayInArgentina()).order("departure_date").limit(200).returns<Trip[]>();
  if (result.error) throw new Error("No se pudieron leer las salidas.");
  const occupancy = result.data.length
    ? await supabase.from("trip_occupancy").select("trip_id, available").in("trip_id", result.data.map((t) => t.id)) : null;
  if (occupancy?.error) throw new Error("No se pudieron leer los cupos.");
  const seats = new Map(occupancy?.data?.map((o) => [o.trip_id, o.available as number]));
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const trips = result.data.filter((t) => fold(`${t.name} ${t.packages.name} ${t.packages.destinations.name}`).includes(fold(q.trim())));

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Consulta rápida</h1>
          <p className="text-sm text-slate-500">Fecha, precio y lugares libres para responder en el momento.</p>
        </div>
        <form role="search" className="flex gap-2">
          <input className="input" name="q" defaultValue={q} placeholder="Destino o paquete" aria-label="Buscar destino" />
          <button className="btn-ghost">Buscar</button>
        </form>
      </header>

      {trips.length === 0 ? (
        <p className="card text-sm text-slate-600">{q ? "No hay salidas abiertas para esa búsqueda." : "Todavía no hay salidas abiertas. Cuando un socio las cargue, aparecen acá."}{" "}
          <Link className="font-semibold text-brand-600 underline" href="/panel/interesados">Anotar al interesado</Link></p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {trips.map((t) => {
            const free = seats.get(t.id) ?? t.capacity;
            const place = t.packages.destinations.name;
            const message = [
              `${place} con New Travel`,
              `Salida: ${formatDate(t.departure_date)} · Regreso: ${formatDate(t.return_date)}`,
              [t.hotel, t.transport, t.packages.meal_plan].filter(Boolean).join(" · "),
              `Precio por persona: ${formatMoney(t.price_per_passenger, t.currency)}`,
              "Sujeto a disponibilidad. ¿Te reservo lugar?",
            ].filter(Boolean).join("\n");
            return (
              <li key={t.id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><h2 className="truncate text-lg font-bold">{place}</h2><p className="truncate text-sm text-slate-500">{t.packages.name}</p></div>
                  <Badge tone={free <= 0 ? "red" : free <= 5 ? "orange" : "green"}>{free <= 0 ? "Completo" : `${free} libres`}</Badge>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <p className="text-sm">{formatDate(t.departure_date)} → {formatDate(t.return_date)}<span className="block text-slate-500">{[t.hotel, t.transport].filter(Boolean).join(" · ") || "Hotel y transporte sin definir"}</span></p>
                  <p className="text-xl font-bold tabular-nums">{formatMoney(t.price_per_passenger, t.currency)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`}>Enviar por WhatsApp</a>
                  <Link className="btn-ghost" href={`/panel/interesados?interes=${encodeURIComponent(`${place}, ${formatDate(t.departure_date)}`)}`}>Anotar interesado</Link>
                  {free > 0 && <Link className="btn-ghost" href={`/panel/pasajeros/nuevo?salida=${t.id}`}>Cargar pasajero</Link>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
