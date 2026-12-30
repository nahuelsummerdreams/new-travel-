"use client";

import { useState } from "react";

const lists = {
  "Playa": ["DNI o pasaporte vigente", "Protector solar", "Traje de baño", "Ojotas y calzado cómodo", "Gorra y anteojos de sol", "Toallón", "Medicación habitual", "Cargador del celular"],
  "Montaña": ["DNI o pasaporte vigente", "Campera abrigada e impermeable", "Calzado con buen agarre", "Ropa en capas", "Guantes y gorro", "Protector solar", "Medicación habitual", "Cargador del celular"],
};
type Kind = keyof typeof lists;

/** Lista para armar la valija: se marca en el momento y no se guarda nada. */
export function Suitcase() {
  const [kind, setKind] = useState<Kind>("Playa");
  const [done, setDone] = useState<string[]>([]);
  const items = lists[kind];
  const ready = items.filter((i) => done.includes(i)).length;
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-bold">Armá tu valija</h3>
        <div className="flex gap-1" role="group" aria-label="Tipo de viaje">
          {(Object.keys(lists) as Kind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${kind === k ? "bg-brand-900 text-white" : "bg-slate-100"}`}>{k}</button>)}
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-accent transition-all duration-500" style={{ width: `${(ready / items.length) * 100}%` }} /></div>
      <p role="status" className="mt-1 text-xs text-slate-500">{ready === items.length ? "¡Valija lista!" : `${ready} de ${items.length}`}</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i}><label className="flex cursor-pointer items-center gap-3 rounded-xl p-2 text-sm hover:bg-slate-50">
            <input type="checkbox" className="size-5 accent-brand-600" checked={done.includes(i)} onChange={(e) => setDone(e.target.checked ? [...done, i] : done.filter((x) => x !== i))} />
            <span className={done.includes(i) ? "text-slate-400 line-through" : ""}>{i}</span></label></li>
        ))}
      </ul>
    </div>
  );
}

const papers = [
  ["Viajes por Argentina", "DNI vigente de cada pasajero, también de los menores."],
  ["Viajes a Brasil", "Los argentinos pueden ingresar con DNI tarjeta vigente o pasaporte."],
  ["Menores de edad", "Para salir del país necesitan acreditar el vínculo y, si no viajan con ambos padres, autorización."],
];

export function BeforeYouGo() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        {papers.map(([title, text]) => (
          <div key={title} className="rounded-2xl border-l-4 border-accent bg-white p-5 shadow-sm"><h3 className="font-bold">{title}</h3><p className="mt-1 text-slate-600">{text}</p></div>
        ))}
        <p className="text-xs text-slate-500">Los requisitos pueden cambiar. Confirmalos antes de viajar en Migraciones y con la agencia.</p>
      </div>
      <Suitcase />
    </div>
  );
}
