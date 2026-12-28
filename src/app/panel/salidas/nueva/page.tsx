import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/form";
import { TripFields } from "@/components/trip-fields";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { saveTrip } from "../actions";

export const metadata: Metadata = { title: "Nueva salida" };

export default async function NewTrip({ searchParams }: { searchParams: Promise<{ paquete?: string }> }) {
  await requireAdmin();
  const { paquete } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase.from("packages")
    .select("id, name, transport, hotel, reference_price, currency").neq("status", "archived").order("name");
  if (error) throw new Error("No se pudieron leer los paquetes.");
  const base = data.find((p) => p.id === paquete) ?? data[0];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/salidas">← Salidas</Link>
      <h1 className="text-2xl font-semibold">Nueva salida</h1>
      {!base ? (
        <p className="card text-sm">Primero <Link className="font-semibold text-brand-600 underline" href="/panel/paquetes/nuevo">creá un paquete</Link>: cada salida es una fecha de un paquete.</p>
      ) : (
        <ActionForm action={saveTrip} className="card grid gap-4 sm:grid-cols-2">
          <TripFields packages={Object.fromEntries(data.map((p) => [p.id, p.name]))}
            value={{ package_id: base.id, name: base.name, transport: base.transport, hotel: base.hotel,
              price_per_passenger: base.reference_price ?? undefined, currency: base.currency }} />
          <div className="col-span-full"><SubmitButton>Guardar salida</SubmitButton></div>
        </ActionForm>
      )}
    </div>
  );
}
