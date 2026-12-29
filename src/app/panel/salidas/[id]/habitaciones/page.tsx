import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Field } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { PrintButton } from "@/components/print-button";
import { roomName } from "@/lib/rooms";
import { requireProfile } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { assign, deleteRoom, saveRoom, unassign } from "./actions";

export const metadata: Metadata = { title: "Habitaciones" };

type Person = { id: string; first_name: string; last_name: string; dni: string };

export default async function Rooms({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const [trip, rooms, assignments, people] = await Promise.all([
    supabase.from("trips").select("id, name, hotel, departure_date").eq("id", id.data).maybeSingle(),
    supabase.from("rooms").select("id, room_number, capacity").eq("trip_id", id.data),
    supabase.from("room_assignments").select("room_id, passenger_id").eq("trip_id", id.data),
    supabase.from("reservation_passengers")
      .select("passengers(id, first_name, last_name, dni), reservations!inner(trip_id, status)")
      .eq("reservations.trip_id", id.data).neq("reservations.status", "cancelled").returns<{ passengers: Person }[]>(),
  ]);
  if (trip.error || rooms.error || assignments.error || people.error) throw new Error("No se pudo leer la distribución.");
  if (!trip.data) notFound();

  const byId = new Map(people.data.map((p) => [p.passengers.id, p.passengers]));
  const assigned = new Set(assignments.data.map((a) => a.passenger_id));
  const free = [...byId.values()].filter((p) => !assigned.has(p.id)).sort((a, b) => a.last_name.localeCompare(b.last_name, "es"));
  const sorted = [...rooms.data].sort((a, b) => a.room_number.localeCompare(b.room_number, "es", { numeric: true }));
  const beds = rooms.data.reduce((sum, r) => sum + r.capacity, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline print:hidden" href={`/panel/salidas/${id.data}`}>← {trip.data.name}</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Habitaciones</h1>
          <p className="text-sm text-slate-500">{trip.data.name} · {trip.data.hotel ?? "Hotel sin definir"} · {formatDate(trip.data.departure_date)}</p>
          <p className="mt-1 text-sm">{byId.size} pasajeros · {beds} plazas en {rooms.data.length} habitaciones · <strong>{free.length} sin asignar</strong></p>
        </div>
        <PrintButton />
      </header>

      {free.length > 0 && (
        <section className="card" aria-label="Sin asignar">
          <h2 className="font-semibold">Sin habitación</h2>
          <p className="mt-2 text-sm">{free.map((p) => `${p.last_name}, ${p.first_name}`).join(" · ")}</p>
        </section>
      )}

      {sorted.length === 0 ? <p className="card text-sm text-slate-500">Todavía no hay habitaciones.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((r) => {
            const inside = assignments.data.filter((a) => a.room_id === r.id);
            return (
              <section key={r.id} className="card break-inside-avoid" aria-label={`Habitación ${r.room_number}`}>
                <h2 className="flex justify-between font-semibold">Habitación {r.room_number} · {roomName(r.capacity)}<span className="tabular-nums text-slate-500">{inside.length}/{r.capacity}</span></h2>
                <ul className="mt-2 space-y-1 text-sm">
                  {inside.map((a) => {
                    const p = byId.get(a.passenger_id);
                    return (
                      <li key={a.passenger_id} className="flex items-center justify-between gap-2">
                        <span>{p ? `${p.last_name}, ${p.first_name} · ${p.dni}` : "Pasajero sin reserva activa"}</span>
                        {isAdmin && (
                          <ActionForm action={unassign} className="print:hidden">
                            <input type="hidden" name="trip_id" value={id.data} /><input type="hidden" name="passenger_id" value={a.passenger_id} />
                            <SubmitButton className="text-xs text-red-700 hover:underline">Quitar</SubmitButton>
                          </ActionForm>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {isAdmin && (
                  <div className="mt-3 space-y-3 print:hidden">
                    {inside.length < r.capacity && free.length > 0 && (
                      <ActionForm action={assign} className="flex flex-wrap gap-2">
                        <input type="hidden" name="trip_id" value={id.data} /><input type="hidden" name="room_id" value={r.id} />
                        <select className="input !w-auto min-w-0 flex-1" name="passenger_id" aria-label={`Pasajero para la habitación ${r.room_number}`} defaultValue="">
                          <option value="">Elegí pasajero</option>
                          {free.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
                        </select>
                        <SubmitButton className="btn-ghost">Asignar</SubmitButton>
                      </ActionForm>
                    )}
                    <details>
                      <summary className="cursor-pointer text-xs text-brand-600">Editar habitación</summary>
                      <ActionForm action={saveRoom} className="mt-2 grid gap-2">
                        <input type="hidden" name="id" value={r.id} /><input type="hidden" name="trip_id" value={id.data} />
                        <Field unique name="room_number" label="Número" value={r.room_number} required />
                        <Field unique name="capacity" label="Capacidad" type="number" min={1} max={20} value={r.capacity} required />
                        <SubmitButton className="btn-ghost">Guardar habitación</SubmitButton>
                      </ActionForm>
                      <ActionForm action={deleteRoom} className="mt-2"><input type="hidden" name="id" value={r.id} />
                        <SubmitButton className="btn-ghost !text-red-700">Quitar habitación</SubmitButton></ActionForm>
                    </details>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <ActionForm action={saveRoom} className="card grid gap-3 print:hidden sm:grid-cols-3">
          <h2 className="col-span-full font-semibold">Nueva habitación</h2>
          <input type="hidden" name="trip_id" value={id.data} />
          <Field name="room_number" label="Número de habitación" required />
          <Field name="capacity" label="Capacidad" type="number" min={1} max={20} value={2} required />
          <div className="flex items-end"><SubmitButton>Crear habitación</SubmitButton></div>
        </ActionForm>
      )}
    </div>
  );
}
