"use client";

import { useState, useTransition } from "react";
import { searchPassengers, type Found } from "@/app/panel/reservas/actions";

/** Elige pasajeros y titular. Envía los campos "passenger" y "holder" del formulario que lo contiene. */
export function PassengerPicker({ initial, initialHolder, onCount, field = "passenger", withHolder = true, legend = "Pasajeros *" }: {
  initial: Found[]; initialHolder?: string; onCount?: (n: number) => void; field?: string; withHolder?: boolean; legend?: string;
}) {
  const [chosen, setChosen] = useState<Found[]>(initial);
  const [holder, setHolder] = useState(initialHolder ?? initial[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Found[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [searching, start] = useTransition();

  const search = () => start(async () => {
    try { setResults(await searchPassengers(query)); setFailed(false); } catch { setFailed(true); }
  });
  const add = (p: Found) => {
    const next = chosen.some((x) => x.id === p.id) ? chosen : [...chosen, p];
    setChosen(next); onCount?.(next.length);
    setHolder((h) => h || p.id);
    setResults(null); setQuery("");
  };
  const remove = (id: string) => {
    const rest = chosen.filter((p) => p.id !== id);
    setChosen(rest); onCount?.(rest.length);
    if (holder === id) setHolder(rest[0]?.id ?? "");
  };

  return (
    <fieldset className="space-y-3">
      <legend className="label">{legend}</legend>
      {chosen.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {chosen.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <input type="hidden" name={field} value={p.id} />
              <span>{p.last_name}, {p.first_name} <span className="text-slate-500">· {p.dni}</span></span>
              <span className="flex items-center gap-3">
                {withHolder && <label className="flex items-center gap-1.5"><input type="radio" name="holder" value={p.id} checked={holder === p.id} onChange={() => setHolder(p.id)} /> Titular</label>}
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
      <p className="sr-only" aria-live="polite">{chosen.length} pasajeros elegidos</p>
    </fieldset>
  );
}
