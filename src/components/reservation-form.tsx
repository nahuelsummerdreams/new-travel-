"use client";

import { useState } from "react";
import { createReservation, type Found } from "@/app/panel/reservas/actions";
import { PassengerPicker } from "@/components/passenger-picker";
import { ActionForm, SubmitButton } from "@/components/form";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { listPrice } from "@/lib/reservations";

export type OpenTrip = { id: string; name: string; departure_date: string; price_per_passenger: string; currency: Currency; available: number };

export function ReservationForm({ trips, initialTrip, initialPassengers, isAdmin }: {
  trips: OpenTrip[]; initialTrip?: string; initialPassengers: Found[]; isAdmin: boolean;
}) {
  const [tripId, setTripId] = useState(trips.find((t) => t.id === initialTrip && t.available > 0)?.id ?? "");
  const [count, setCount] = useState(initialPassengers.length);
  const trip = trips.find((t) => t.id === tripId);

  return (
    <ActionForm action={createReservation} className="card grid gap-5">
      <div>
        <label className="label" htmlFor="trip">Salida *</label>
        <select className="input" id="trip" name="trip" value={tripId} onChange={(e) => setTripId(e.target.value)} required>
          <option value="">Elegí una salida</option>
          {trips.map((t) => (
            <option key={t.id} value={t.id} disabled={t.available <= 0}>
              {formatDate(t.departure_date)} · {t.name} ({t.available > 0 ? `${t.available} lugares` : "completo"})
            </option>
          ))}
        </select>
      </div>

      <PassengerPicker initial={initialPassengers} onCount={setCount} />

      {trip && count > 0 && (
        <p className="rounded-lg bg-brand-50 p-3 text-sm">Precio de lista: <strong>{formatMoney(listPrice(trip.price_per_passenger, count), trip.currency)}</strong>
          <span className="text-slate-600"> ({count} × {formatMoney(trip.price_per_passenger, trip.currency)})</span></p>
      )}
      {isAdmin && (
        <div><label className="label" htmlFor="total_price">Precio acordado (solo si difiere del de lista)</label>
          <input className="input" id="total_price" name="total_price" inputMode="decimal" /></div>
      )}
      <div><label className="label" htmlFor="notes">Observaciones</label><textarea className="input" id="notes" name="notes" rows={2} /></div>
      <div><SubmitButton>Crear reserva</SubmitButton></div>
    </ActionForm>
  );
}
