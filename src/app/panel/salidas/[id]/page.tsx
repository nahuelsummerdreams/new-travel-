import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteForm } from "@/components/delete-form";
import { Badge } from "@/components/fields";
import { Itinerary } from "@/components/itinerary";
import { ActionForm, SubmitButton } from "@/components/form";
import { TripFields, type Trip } from "@/components/trip-fields";
import { requireProfile } from "@/lib/auth";
import { effectiveTripStatus, tripStatus } from "@/lib/catalog";
import { formatDate, formatMoney, todayInArgentina } from "@/lib/format";
import { reservationStatus, type ReservationStatus } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";
import { deleteTrip, saveTrip } from "../actions";

type Booking = { id: string; status: ReservationStatus; holder: { first_name: string; last_name: string }; reservation_passengers: unknown[] };

export const metadata: Metadata = { title: "Salida" };

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const [trip, seats, packages, bookings, itinerary] = await Promise.all([
    supabase.from("trips").select("*").eq("id", id.data).maybeSingle<Trip>(),
    supabase.from("trip_occupancy").select("occupied, available").eq("trip_id", id.data).maybeSingle(),
    supabase.from("packages").select("id, name").order("name"),
    supabase.from("reservations")
      .select("id, status, holder:passengers!reservations_organization_id_holder_passenger_id_fkey(first_name, last_name), reservation_passengers(passenger_id)")
      .eq("trip_id", id.data).order("reserved_at").returns<Booking[]>(),
    supabase.from("trip_itinerary").select("id, activity_date, activity_time, title, location, description, notes")
      .eq("trip_id", id.data).order("activity_date").order("activity_time", { nullsFirst: true }),
  ]);
  if (trip.error || seats.error || packages.error || bookings.error || itinerary.error) throw new Error("No se pudo leer la salida.");
  const t = trip.data;
  if (!t) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/salidas">← Salidas</Link>
      <header>
        <h1 className="text-2xl font-semibold">{t.name}</h1>
        <p className="text-sm text-slate-500">{formatDate(t.departure_date)} al {formatDate(t.return_date)} · {formatMoney(t.price_per_passenger, t.currency)} por pasajero</p>
        <p className="mt-2 flex gap-2">
          <Badge tone={t.status === "confirmed" ? "green" : "slate"}>{tripStatus[effectiveTripStatus(t, todayInArgentina())]}</Badge>
          {seats.data?.available === 0 && <Badge tone="orange">Completo</Badge>}
          {t.published && <Badge tone="green">Publicada</Badge>}
        </p>
      </header>

      <dl className="grid grid-cols-3 gap-4">
        {[["Capacidad", t.capacity], ["Ocupados", seats.data?.occupied ?? 0], ["Disponibles", seats.data?.available ?? t.capacity]].map(([k, v]) => (
          <div key={k} className="card"><dt className="text-sm text-slate-500">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Reservas</h2>
          {["preparing", "confirmed"].includes(t.status) && seats.data?.available !== 0 && <Link className="btn-ghost" href={`/panel/reservas/nueva?salida=${t.id}`}>Nueva reserva</Link>}
        </div>
        {bookings.data.length === 0 ? <p className="mt-2 text-sm text-slate-500">Sin reservas todavía.</p> : (
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {bookings.data.map((b) => (
              <li key={b.id} className="flex justify-between gap-3 py-2">
                <Link className="text-brand-600 hover:underline" href={`/panel/reservas/${b.id}`}>{b.holder.last_name}, {b.holder.first_name}</Link>
                <span className="text-slate-500">{b.reservation_passengers.length} pas. · {reservationStatus[b.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-3" aria-label="Descargar lista de pasajeros">
        <div><h2 className="font-bold">Lista de pasajeros del grupo</h2><p className="text-sm text-slate-500">Apellido, nombre, DNI y nacimiento. El PDF trae logo y casillero para marcar quién sube.</p></div>
        <div className="flex gap-2">
          {/* Son descargas: enlace común, sin navegación de la app. */}
          <a className="btn" href={`/panel/salidas/${t.id}/listado/exportar?formato=pasajeros&tipo=xlsx`}>Descargar Excel</a>
          <a className="btn" href={`/panel/salidas/${t.id}/listado/exportar?formato=pasajeros&tipo=pdf`}>Descargar PDF</a>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <Link className="btn-ghost" href={`/panel/salidas/${t.id}/listado`}>Otros listados</Link>
        <Link className="btn-ghost" href={`/panel/salidas/${t.id}/habitaciones`}>Habitaciones</Link>
        <Link className="btn-ghost" href={`/panel/documentacion?salida=${t.id}`}>Documentación</Link>
      </div>

      <Itinerary trip={t} items={itinerary.data} isAdmin={isAdmin} />

      <ActionForm action={saveTrip} className="card grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="id" value={t.id} />
        <fieldset disabled={!isAdmin} className="col-span-full grid gap-4 sm:grid-cols-2">
          <TripFields value={t} packages={Object.fromEntries(packages.data.map((p) => [p.id, p.name]))} />
        </fieldset>
        {isAdmin && <div className="col-span-full"><SubmitButton>Guardar cambios</SubmitButton></div>}
      </ActionForm>
      {isAdmin && <DeleteForm id={t.id} label="Eliminar salida" action={deleteTrip} />}
    </div>
  );
}
