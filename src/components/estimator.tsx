"use client";

import { useState } from "react";
import { formatMoney, type Currency } from "@/lib/format";
import { whatsappLink } from "@/lib/site";

export function Estimator({ price, currency, number, name }: { price: number; currency: Currency; number: string | null; name: string }) {
  const [people, setPeople] = useState(2);
  const total = formatMoney((Math.round(Number(price) * 100) * people) / 100, currency);
  return (
    <div className="rounded-2xl bg-brand-50 p-4" role="group" aria-label="Calculá tu viaje">
      <p className="text-sm font-semibold">¿Cuántos viajan?</p>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" className="btn-ghost !size-9 !p-0" aria-label="Menos pasajeros" onClick={() => setPeople((n) => Math.max(1, n - 1))}>−</button>
        <output className="w-6 text-center text-lg font-bold tabular-nums">{people}</output>
        <button type="button" className="btn-ghost !size-9 !p-0" aria-label="Más pasajeros" onClick={() => setPeople((n) => Math.min(20, n + 1))}>+</button>
      </div>
      <p className="mt-3 text-sm text-slate-600">Total estimado</p>
      <p className="text-2xl font-bold">{total} <span className="text-sm font-normal text-slate-500">{currency}</span></p>
      {number && <a className="btn-web mt-3 w-full" target="_blank" rel="noopener"
        href={whatsappLink(number, `Hola New Travel, somos ${people} y queremos consultar por “${name}”.`)}>Consultar para {people}</a>}
    </div>
  );
}
