import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteForm } from "@/components/delete-form";
import { Badge } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { TripFields, type Trip } from "@/components/trip-fields";
import { requireProfile } from "@/lib/auth";
import { tripStatus } from "@/lib/catalog";
import { formatDate, formatMoney } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { deleteTrip, saveTrip } from "../actions";

export const metadata: Metadata = { title: "Salida" };

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const [trip, seats, packages] = await Promise.all([
    supabase.from("trips").select("*").eq("id", id.data).maybeSingle<Trip>(),
    supabase.from("trip_occupancy").select("occupied, available").eq("trip_id", id.data).maybeSingle(),
    supabase.from("packages").select("id, name").order("name"),
  ]);
  if (trip.error || seats.error || packages.error) throw new Error("No se pudo leer la salida.");
  const t = trip.data;
  if (!t) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/salidas">← Salidas</Link>
      <header>
        <h1 className="text-2xl font-semibold">{t.name}</h1>
        <p className="text-sm text-slate-500">{formatDate(t.departure_date)} al {formatDate(t.return_date)} · {formatMoney(t.price_per_passenger, t.currency)} por pasajero</p>
        <p className="mt-2 flex gap-2">
          <Badge tone={t.status === "confirmed" ? "green" : "slate"}>{tripStatus[t.status]}</Badge>
          {seats.data?.available === 0 && <Badge tone="orange">Completo</Badge>}
          {t.published && <Badge tone="green">Publicada</Badge>}
        </p>
      </header>

      <dl className="grid grid-cols-3 gap-4">
        {[["Capacidad", t.capacity], ["Ocupados", seats.data?.occupied ?? 0], ["Disponibles", seats.data?.available ?? t.capacity]].map(([k, v]) => (
          <div key={k} className="card"><dt className="text-sm text-slate-500">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>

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
