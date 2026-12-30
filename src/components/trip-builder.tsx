"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { whatsappLink } from "@/lib/site";

export type BuilderPlace = { name: string; photo?: string };
const companions = ["En familia", "Con amigos", "En pareja", "Voy solo/a"];
const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

/** El visitante arma su consulta y la ve tomar forma. No se guarda nada: se envía por WhatsApp. */
export function TripBuilder({ places, number }: { places: BuilderPlace[]; number: string | null }) {
  const [place, setPlace] = useState(places[0]?.name ?? "");
  const [people, setPeople] = useState(2);
  const [month, setMonth] = useState("");
  const [group, setGroup] = useState(companions[0]);
  const current = places.find((p) => p.name === place);
  const message = `Hola New Travel, quiero viajar a ${place}. Somos ${people} (${group.toLowerCase()})${month ? `, en ${month.toLowerCase()}` : ""}. ¿Qué opciones tienen?`;
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-95 ${on ? "border-brand-900 bg-brand-900 text-white shadow" : "border-slate-300 bg-white hover:border-brand-500"}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <div className="space-y-6">
        <fieldset><legend className="mb-2 font-bold">1. ¿A dónde?</legend>
          <div className="flex flex-wrap gap-2">{places.map((p) => <button key={p.name} type="button" aria-pressed={place === p.name} className={chip(place === p.name)} onClick={() => setPlace(p.name)}>{p.name}</button>)}</div></fieldset>
        <fieldset><legend className="mb-2 font-bold">2. ¿Cuántos son?</legend>
          <div className="flex items-center gap-4">
            <button type="button" aria-label="Uno menos" className="grid size-11 place-items-center rounded-full bg-white shadow ring-1 ring-black/5 active:scale-90 disabled:opacity-40" disabled={people <= 1} onClick={() => setPeople(people - 1)}><Minus size={18} aria-hidden /></button>
            <output className="w-12 text-center text-4xl font-bold tabular-nums">{people}</output>
            <button type="button" aria-label="Uno más" className="grid size-11 place-items-center rounded-full bg-accent text-brand-900 shadow active:scale-90 disabled:opacity-40" disabled={people >= 30} onClick={() => setPeople(people + 1)}><Plus size={18} aria-hidden /></button>
          </div></fieldset>
        <fieldset><legend className="mb-2 font-bold">3. ¿Con quién?</legend>
          <div className="flex flex-wrap gap-2">{companions.map((c) => <button key={c} type="button" aria-pressed={group === c} className={chip(group === c)} onClick={() => setGroup(c)}>{c}</button>)}</div></fieldset>
        <label className="block"><span className="mb-2 block font-bold">4. ¿Cuándo?</span>
          <select className="input !w-auto !rounded-full !text-base" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Todavía no sé</option>{months.map((m) => <option key={m}>{m}</option>)}
          </select></label>
      </div>

      <div className="relative flex min-h-96 flex-col justify-end overflow-hidden rounded-[2rem] bg-brand-900 text-white shadow-2xl">
        {current?.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={current.photo} src={current.photo} alt={`Foto de ${place}`} loading="lazy" className="pop absolute inset-0 h-full w-full object-cover" />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
        <div className="relative p-6" aria-live="polite">
          <p className="text-xs font-bold tracking-[0.3em] text-accent uppercase">Tu viaje</p>
          <p key={place} className="pop mt-1 text-4xl font-bold tracking-tight">{place}</p>
          <p className="mt-1 text-white/85">{people} {people === 1 ? "persona" : "personas"} · {group.toLowerCase()}{month ? ` · ${month.toLowerCase()}` : ""}</p>
          {number
            ? <a className="btn-web mt-4 w-full !py-3.5 !text-base" target="_blank" rel="noopener" href={whatsappLink(number, message)}>Pedir mi propuesta por WhatsApp</a>
            : <a className="btn-web mt-4 w-full" href="/contacto">Contactar</a>}
        </div>
      </div>
    </div>
  );
}
