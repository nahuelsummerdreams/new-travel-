"use client";

import { useState } from "react";
import { PassengerPicker } from "@/components/passenger-picker";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { roomType } from "@/lib/rooms";

export type EnrollPack = { id: string; name: string };
export type EnrollTrip = { id: string; name: string; packId: string; pack: string; departure_date: string; price: number; currency: Currency; available: number };

/** Viaje, habitación y acompañantes, dentro del mismo formulario del pasajero. */
export function TripEnroll({ packs, trips, initialTrip = "" }: { packs: EnrollPack[]; trips: EnrollTrip[]; initialTrip?: string }) {
  const first = trips.find((t) => t.id === initialTrip);
  const [packId, setPackId] = useState(first?.packId ?? "");
  const [tripId, setTripId] = useState(first?.id ?? "");
  const [room, setRoom] = useState("");
  const [companions, setCompanions] = useState(0);
  const trip = trips.find((t) => t.id === tripId);
  const dates = trips.filter((t) => t.packId === packId);
  // Al elegir un paquete con una sola fecha abierta, queda seleccionada.
  const choosePack = (id: string) => {
    setPackId(id);
    const open = trips.filter((t) => t.packId === id && t.available > 0);
    setTripId(open.length === 1 ? open[0].id : "");
  };
  const beds = Number(room);

  return (
    <fieldset className="col-span-full grid gap-4 rounded-2xl border-2 border-brand-100 bg-brand-50/50 p-4 sm:grid-cols-2">
      <legend className="px-1 text-sm font-bold text-brand-900">¿A qué viaje lo cargás?</legend>
      <label className="block sm:col-span-2"><span className="label">Paquete</span>
        <select className="input" name="package" value={packId} onChange={(e) => choosePack(e.target.value)}>
          <option value="">Sin paquete todavía (solo registrar la persona)</option>
          {packs.map((p) => {
            const n = trips.filter((t) => t.packId === p.id).length;
            return <option key={p.id} value={p.id}>{p.name}{n === 0 ? " · sin fecha todavía" : ""}</option>;
          })}
        </select></label>
      {packId && dates.length > 0 && (
        <label className="block sm:col-span-2"><span className="label">Fecha de salida</span>
          <select className="input" name="trip" value={tripId} onChange={(e) => setTripId(e.target.value)}>
            <option value="">Todavía no eligió fecha</option>
            {dates.map((t) => (
              <option key={t.id} value={t.id} disabled={t.available <= 0}>
                Sale {formatDate(t.departure_date)} ({t.available > 0 ? `${t.available} lugares` : "completo"})
              </option>
            ))}
          </select></label>
      )}
      {packId && !trip && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 sm:col-span-2">
          {dates.length === 0 ? "Este paquete todavía no tiene fecha de salida." : "Sin fecha elegida."} Se guarda el pasajero y queda anotado en <b>Interesados</b> con este paquete. La reserva y la habitación se hacen cuando haya fecha.
        </p>
      )}
      {trip && (
        <>
          <label className="block"><span className="label">Habitación</span>
            <select className="input" name="room" value={room} onChange={(e) => setRoom(e.target.value)}>
              <option value="">Todavía sin definir</option>
              {Object.entries(roomType).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></label>
          <p className="self-end pb-2 text-sm">{trip.name}<span className="block text-slate-500">{formatMoney(trip.price, trip.currency)} por pasajero</span></p>
          <div className="sm:col-span-2">
            <PassengerPicker initial={[]} field="companion" withHolder={false} legend="¿Con quién viaja? (acompañantes ya cargados)" onCount={setCompanions} />
            {beds > 0 && (
              <p className={`mt-2 text-sm font-semibold ${companions + 1 > beds ? "text-red-700" : "text-brand-600"}`}>
                Habitación {roomType[beds].toLowerCase()}: {companions + 1} de {beds} camas{companions + 1 < beds ? " (quedan lugares para sumar después)" : companions + 1 > beds ? " — sobran pasajeros" : ""}
              </p>
            )}
          </div>
        </>
      )}
    </fieldset>
  );
}
