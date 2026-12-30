import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/form";
import { NewPassengerFields } from "@/components/passenger-fields";
import { TripEnroll } from "@/components/trip-enroll";
import { todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { createPassenger } from "../actions";

export const metadata: Metadata = { title: "Nuevo pasajero" };

export default async function NewPassenger({ searchParams }: { searchParams: Promise<{ salida?: string }> }) {
  const { salida = "" } = await searchParams;
  const profile = await requireProfile();
  const supabase = await createClient();
  const trips = await supabase.from("trips").select("id, name, departure_date, price_per_passenger, currency, capacity, package_id, packages(name), fares")
    .in("status", ["preparing", "confirmed"]).gte("departure_date", todayInArgentina()).order("departure_date").limit(200)
    .returns<{ id: string; name: string; departure_date: string; price_per_passenger: number; currency: "ARS" | "USD"; capacity: number; package_id: string; packages: { name: string }; fares: unknown[] }[]>();
  if (trips.error) throw new Error("No se pudieron leer las salidas.");
  const occupancy = trips.data.length
    ? await supabase.from("trip_occupancy").select("trip_id, available").in("trip_id", trips.data.map((t) => t.id)) : null;
  if (occupancy?.error) throw new Error("No se pudieron leer los cupos.");
  const seats = new Map(occupancy?.data?.map((o) => [o.trip_id, o.available]));
  // Las salidas con varias tarifas se reservan desde "Nueva reserva", donde se elige cuál.
  const open = trips.data.filter((t) => t.fares.length === 0).map((t) => ({ id: t.id, name: t.name, packId: t.package_id, pack: t.packages.name, departure_date: t.departure_date, price: t.price_per_passenger, currency: t.currency, available: seats.get(t.id) ?? t.capacity }));
  const packs = await supabase.from("packages").select("id, name").eq("status", "active").order("name").limit(200);
  if (packs.error) throw new Error("No se pudieron leer los paquetes.");
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/pasajeros">← Pasajeros</Link>
      <h1 className="text-2xl font-semibold">Nuevo pasajero</h1>
      {profile.role !== "admin" && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Revisá nombre, apellido y DNI antes de guardar: después solo un socio puede corregirlos.</p>
      )}
      <ActionForm action={createPassenger} className="card grid gap-6">
        <NewPassengerFields>
        {trips.data.some((t) => t.fares.length > 0) && <p className="col-span-full text-sm text-slate-500">Los viajes con varias tarifas (habitación o coche cama) se reservan desde <Link className="font-semibold underline" href="/panel/reservas/nueva">Nueva reserva</Link>.</p>}
        {packs.data.length > 0 ? <TripEnroll packs={packs.data} trips={open} initialTrip={salida} /> : (
          <p className="col-span-full rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Todavía no hay paquetes activos. {profile.role === "admin"
              ? <Link className="font-semibold underline" href="/panel/paquetes">Ir a Paquetes</Link> : "Pedile a un socio que los active."}
          </p>
        )}
        </NewPassengerFields>
        <div className="col-span-full"><SubmitButton>Guardar pasajero</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
