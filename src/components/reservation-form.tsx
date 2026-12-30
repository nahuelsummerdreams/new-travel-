"use client";

import { useState } from "react";
import { createReservation, type Found } from "@/app/panel/reservas/actions";
import { NewPassengers } from "@/components/new-passengers";
import { PassengerPicker } from "@/components/passenger-picker";
import { ActionForm, SubmitButton } from "@/components/form";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { listPrice } from "@/lib/reservations";

export type OpenTrip = { id: string; name: string; departure_date: string; price_per_passenger: string; currency: Currency; available: number; fares: { label: string; price: number }[] };

export function ReservationForm({ trips, initialTrip, initialPassengers, isAdmin }: {
  trips: OpenTrip[]; initialTrip?: string; initialPassengers: Found[]; isAdmin: boolean;
}) {
  const [tripId, setTripId] = useState(trips.find((t) => t.id === initialTrip && t.available > 0)?.id ?? "");
  const [existing, setExisting] = useState(initialPassengers.length);
  const [rows, setRows] = useState<number[]>(initialPassengers.length ? [] : [1]);
  const [typed, setTyped] = useState(0);
  const [chosen, setChosen] = useState("");
  const count = existing + typed;
  const trip = trips.find((t) => t.id === tripId);
  const fare = trip?.fares.find((f) => String(f.price) === chosen) ?? trip?.fares[0];
  const unit = fare ? String(fare.price) : trip?.price_per_passenger ?? "0";

  return (
    <ActionForm action={createReservation} className="card grid gap-5">
      {/* Cuenta las filas nuevas que ya tienen algo escrito. */}
      <div className="contents" onInput={(e) => setTyped([...e.currentTarget.querySelectorAll<HTMLInputElement>('input[name="new_dni"]')].filter((i) => i.value.trim()).length)}
        onClick={(e) => { const box = e.currentTarget; setTimeout(() => setTyped([...box.querySelectorAll<HTMLInputElement>('input[name="new_dni"]')].filter((i) => i.value.trim()).length)); }}>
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

      {trip && trip.fares.length > 0 && (
        <div><label className="label" htmlFor="fare">Tarifa *</label>
          <select className="input" id="fare" name="fare" value={String(fare!.price)} onChange={(e) => setChosen(e.target.value)}>
            {trip.fares.map((f) => <option key={f.label} value={f.price}>{f.label} · {formatMoney(String(f.price), trip.currency)}</option>)}
          </select></div>
      )}

      <NewPassengers rows={rows} setRows={setRows} firstIsHolder={existing === 0} />
      <PassengerPicker initial={initialPassengers} onCount={setExisting} legend="Pasajeros ya cargados (opcional)" />
      <p role="status" className="rounded-2xl bg-brand-900 p-3 text-center font-bold text-white">
        {count === 0 ? "Todavía no hay pasajeros en la reserva" : `Reserva para ${count} ${count === 1 ? "pasajero" : "pasajeros"}`}</p>

      {trip && count > 0 && (
        <p className="rounded-lg bg-brand-50 p-3 text-sm">Precio de lista: <strong>{formatMoney(listPrice(unit, count), trip.currency)}</strong>
          <span className="text-slate-600"> ({count} × {formatMoney(unit, trip.currency)})</span></p>
      )}
      {isAdmin && (
        <div><label className="label" htmlFor="total_price">Precio acordado (solo si difiere del de lista)</label>
          <input className="input" id="total_price" name="total_price" inputMode="decimal" /></div>
      )}
      <div><label className="label" htmlFor="notes">Observaciones</label><textarea className="input" id="notes" name="notes" rows={2} /></div>
      <div><SubmitButton>Crear reserva</SubmitButton></div>
      </div>
    </ActionForm>
  );
}
