import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { searchTerms } from "@/lib/passengers";
import { parseReservationCode, reservationCode } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Buscar" };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireProfile();
  const { q = "" } = await searchParams;
  const terms = searchTerms(q);
  const supabase = await createClient();
  const name = `%${q.trim().replace(/[%_\\]/g, "")}%`;
  let people = supabase.from("passengers").select("id, first_name, last_name, dni").is("archived_at", null).order("last_name").limit(10);
  for (const term of terms) people = people.ilike("search_text", `%${term}%`);
  const [passengers, trips, packages] = terms.length ? await Promise.all([
    people,
    supabase.from("trips").select("id, name, departure_date").ilike("name", name).order("departure_date", { ascending: false }).limit(10),
    supabase.from("packages").select("id, name").ilike("name", name).order("name").limit(10),
  ]) : [null, null, null];
  if (passengers?.error || trips?.error || packages?.error) throw new Error("No se pudo buscar.");

  // Con un código de reserva se muestra la reserva y quiénes viajan en ella.
  const code = parseReservationCode(q);
  const booking = code === null ? null : await supabase.from("reservations")
    .select("id, number, trips(name, departure_date), reservation_passengers(passengers(id, first_name, last_name, dni))")
    .eq("number", code).maybeSingle<{ id: string; number: number; trips: { name: string; departure_date: string }; reservation_passengers: { passengers: { id: string; first_name: string; last_name: string; dni: string } }[] }>();
  if (booking?.error) throw new Error("No se pudo buscar.");
  const found = booking?.data;

  const groups = [
    ["Pasajeros", (passengers?.data ?? []).map((p) => ({ href: `/panel/pasajeros/${p.id}`, label: `${p.last_name}, ${p.first_name}`, hint: `DNI ${p.dni}` }))],
    ["Salidas", (trips?.data ?? []).map((t) => ({ href: `/panel/salidas/${t.id}`, label: t.name, hint: formatDate(t.departure_date) }))],
    ["Paquetes", (packages?.data ?? []).map((p) => ({ href: `/panel/paquetes/${p.id}`, label: p.name, hint: "" }))],
  ] as const;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Resultados{q ? ` para “${q}”` : ""}</h1>
      {found && (
        <section className="card" aria-label="Reserva">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold"><Link className="text-brand-600 hover:underline" href={`/panel/reservas/${found.id}`}>Reserva {reservationCode(found.number)}</Link></h2>
            <span className="rounded-full bg-brand-900 px-3 py-1 text-sm font-bold text-white">{found.reservation_passengers.length} {found.reservation_passengers.length === 1 ? "pasajero" : "pasajeros"}</span>
          </div>
          <p className="text-sm text-slate-500">{found.trips.name} · sale el {formatDate(found.trips.departure_date)}</p>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {found.reservation_passengers.map(({ passengers: p }) => <li key={p.id} className="flex justify-between gap-3 py-2"><Link className="font-medium text-brand-600 hover:underline" href={`/panel/pasajeros/${p.id}`}>{p.last_name}, {p.first_name}</Link><span className="text-slate-500">DNI {p.dni}</span></li>)}
          </ul>
        </section>
      )}
      {found ? null : groups.every(([, items]) => items.length === 0) ? <p className="card text-sm text-slate-600">{terms.length ? "No encontramos coincidencias." : "Escribí un código de reserva, nombre, DNI, salida o paquete."}</p>
        : groups.map(([title, items]) => items.length > 0 && (
          <section key={title} className="card" aria-label={title}>
            <h2 className="font-semibold">{title}</h2>
            <ul className="mt-2 divide-y divide-slate-100 text-sm">
              {items.map((i) => <li key={i.href} className="flex justify-between gap-3 py-2"><Link className="text-brand-600 hover:underline" href={i.href}>{i.label}</Link><span className="text-slate-500">{i.hint}</span></li>)}
            </ul>
          </section>
        ))}
    </div>
  );
}
