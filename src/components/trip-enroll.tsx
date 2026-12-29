"use client";

import { useState } from "react";
import { PassengerPicker } from "@/components/passenger-picker";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { roomType } from "@/lib/rooms";

export type EnrollTrip = { id: string; name: string; pack: string; departure_date: string; price: number; currency: Currency; available: number };

/** Viaje, habitación y acompañantes, dentro del mismo formulario del pasajero. */
export function TripEnroll({ trips }: { trips: EnrollTrip[] }) {
  const [tripId, setTripId] = useState("");
  const [room, setRoom] = useState("");
  const [companions, setCompanions] = useState(0);
  const trip = trips.find((t) => t.id === tripId);
  const beds = Number(room);

  return (
    <fieldset className="col-span-full grid gap-4 rounded-2xl border-2 border-brand-100 bg-brand-50/50 p-4 sm:grid-cols-2">
      <legend className="px-1 text-sm font-bold text-brand-900">¿A qué viaje lo cargás?</legend>
      <label className="block sm:col-span-2"><span className="label">Paquete y fecha de salida</span>
        <select className="input" name="trip" value={tripId} onChange={(e) => setTripId(e.target.value)}>
          <option value="">Sin viaje todavía (solo registrar la persona)</option>
          {trips.map((t) => (
            <option key={t.id} value={t.id} disabled={t.available <= 0}>
              {t.pack} · sale {formatDate(t.departure_date)} ({t.available > 0 ? `${t.available} lugares` : "completo"})
            </option>
          ))}
        </select></label>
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
