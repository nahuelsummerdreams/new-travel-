import type { Metadata } from "next";
import Link from "next/link";
import { ReservationForm, type OpenTrip } from "@/components/reservation-form";
import { requireProfile } from "@/lib/auth";
import { todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Nueva reserva" };

export default async function NewReservation({ searchParams }: { searchParams: Promise<{ salida?: string; pasajero?: string }> }) {
  const profile = await requireProfile();
  const { salida, pasajero } = await searchParams;
  const supabase = await createClient();
  const [trips, preselected] = await Promise.all([
    supabase.from("trips").select("id, name, departure_date, price_per_passenger, currency, capacity, fares")
      .in("status", ["preparing", "confirmed"]).gte("departure_date", todayInArgentina()).order("departure_date").limit(200),
    pasajero && /^[0-9a-f-]{36}$/i.test(pasajero)
      ? supabase.from("passengers").select("id, first_name, last_name, dni").eq("id", pasajero).is("archived_at", null) : null,
  ]);
  if (trips.error || preselected?.error) throw new Error("No se pudieron leer las salidas.");
  const occupancy = trips.data.length
    ? await supabase.from("trip_occupancy").select("trip_id, available").in("trip_id", trips.data.map((t) => t.id)) : null;
  if (occupancy?.error) throw new Error("No se pudieron leer los cupos.");
  const seats = new Map(occupancy?.data?.map((o) => [o.trip_id, o.available]));
  const open: OpenTrip[] = trips.data.map((t) => ({ ...t, price_per_passenger: String(t.price_per_passenger), available: seats.get(t.id) ?? t.capacity }));

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/reservas">← Reservas</Link>
      <h1 className="text-2xl font-semibold">Nueva reserva</h1>
      {open.length === 0 ? (
        <p className="card text-sm">No hay salidas abiertas. Una salida admite reservas cuando está “En preparación” o “Confirmado” y todavía no partió.</p>
      ) : (
        <ReservationForm trips={open} initialTrip={salida} initialPassengers={preselected?.data ?? []} isAdmin={profile.role === "admin"} />
      )}
    </div>
  );
}
