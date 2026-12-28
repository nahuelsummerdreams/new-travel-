"use client";

import { useState, useTransition } from "react";
import { createReservation, searchPassengers, type Found } from "@/app/panel/reservas/actions";
import { ActionForm, SubmitButton } from "@/components/form";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { listPrice } from "@/lib/reservations";

export type OpenTrip = { id: string; name: string; departure_date: string; price_per_passenger: string; currency: Currency; available: number };

export function ReservationForm({ trips, initialTrip, initialPassengers, isAdmin }: {
  trips: OpenTrip[]; initialTrip?: string; initialPassengers: Found[]; isAdmin: boolean;
}) {
  const [tripId, setTripId] = useState(trips.find((t) => t.id === initialTrip && t.available > 0)?.id ?? "");
  const [chosen, setChosen] = useState<Found[]>(initialPassengers);
  const [holder, setHolder] = useState(initialPassengers[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Found[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [searching, start] = useTransition();
  const trip = trips.find((t) => t.id === tripId);

  const search = () => start(async () => {
    try { setResults(await searchPassengers(query)); setFailed(false); } catch { setFailed(true); }
  });
  const add = (p: Found) => {
    setChosen((list) => (list.some((x) => x.id === p.id) ? list : [...list, p]));
    setHolder((h) => h || p.id);
    setResults(null); setQuery("");
  };
  const remove = (id: string) => {
    const rest = chosen.filter((p) => p.id !== id);
    setChosen(rest);
    if (holder === id) setHolder(rest[0]?.id ?? "");
  };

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

      <fieldset className="space-y-3">
        <legend className="label">Pasajeros *</legend>
        {chosen.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {chosen.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <input type="hidden" name="passenger" value={p.id} />
                <span>{p.last_name}, {p.first_name} <span className="text-slate-500">· {p.dni}</span></span>
                <span className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5"><input type="radio" name="holder" value={p.id} checked={holder === p.id} onChange={() => setHolder(p.id)} /> Titular</label>
                  <button type="button" className="text-red-700 hover:underline" onClick={() => remove(p.id)}>Quitar</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input className="input" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar pasajero" placeholder="Nombre, apellido o DNI"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }} />
          <button type="button" className="btn-ghost shrink-0" onClick={search} disabled={searching}>{searching ? "Buscando…" : "Buscar"}</button>
        </div>
        {failed && <p role="alert" className="text-sm text-red-700">No se pudo buscar. Probá de nuevo.</p>}
        {results && (results.length === 0
          ? <p className="text-sm text-slate-500">Sin coincidencias. <a className="font-semibold text-brand-600 underline" href="/panel/pasajeros/nuevo" target="_blank">Cargar pasajero nuevo</a></p>
          : <ul className="space-y-1">{results.map((p) => (
              <li key={p.id}><button type="button" className="btn-ghost w-full !justify-start" onClick={() => add(p)}>Agregar: {p.last_name}, {p.first_name} · {p.dni}</button></li>
            ))}</ul>)}
      </fieldset>

      {trip && chosen.length > 0 && (
        <p className="rounded-lg bg-brand-50 p-3 text-sm">Precio de lista: <strong>{formatMoney(listPrice(trip.price_per_passenger, chosen.length), trip.currency)}</strong>
          <span className="text-slate-600"> ({chosen.length} × {formatMoney(trip.price_per_passenger, trip.currency)})</span></p>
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
