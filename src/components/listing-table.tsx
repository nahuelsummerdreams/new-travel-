"use client";

import { useState } from "react";

export function ListingTable({ headers, body }: { headers: string[]; body: string[][] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ column: number; desc: boolean } | null>(null);
  const plain = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const terms = plain(query).split(/\s+/).filter(Boolean);
  let rows = body.filter((r) => { const line = plain(r.join(" ")); return terms.every((t) => line.includes(t)); });
  if (sort) rows = [...rows].sort((a, b) => a[sort.column].localeCompare(b[sort.column], "es", { numeric: true }) * (sort.desc ? -1 : 1));

  return (
    <div className="space-y-2">
      <input className="input print:hidden" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar en el listado"
        placeholder="Buscar o filtrar: apellido, DNI, habitación, Pendiente, Confirmada…" />
      <div className="card overflow-x-auto !p-0 print:overflow-visible print:border-0 print:shadow-none">
        <table className="w-full text-left text-sm print:text-[10px]">
          <thead className="border-b border-slate-200 text-xs text-slate-500">
            <tr>{headers.map((h, i) => (
              <th key={h} className="px-3 py-2 whitespace-nowrap" aria-sort={sort?.column === i ? (sort.desc ? "descending" : "ascending") : undefined}>
                <button type="button" className="font-semibold uppercase" onClick={() => setSort({ column: i, desc: sort?.column === i && !sort.desc })}>
                  {h}{sort?.column === i ? (sort.desc ? " ↓" : " ↑") : ""}
                </button>
              </th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, i) => <tr key={i} className="break-inside-avoid">{r.map((c, j) => <td key={j} className="px-3 py-2 tabular-nums print:px-1">{c}</td>)}</tr>)}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-4 text-sm text-slate-500">Sin coincidencias.</p>}
      </div>
    </div>
  );
}
