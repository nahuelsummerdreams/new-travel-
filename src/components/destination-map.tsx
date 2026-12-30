"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { destinationPhotos } from "@/lib/destinations";
import { whatsappLink } from "@/lib/site";

type Pin = { name: string; area: string; side: "up" | "down"; x: number; y: number };
export type MapInfo = { description: string | null; href: string };

export function DestinationMap({ land, pins, info, number, width, height }: {
  land: { d: string; home: boolean }[]; pins: Pin[]; info: Record<string, MapInfo>; number: string | null; width: number; height: number;
}) {
  const [selected, setSelected] = useState("Florianópolis");
  const pin = pins.find((p) => p.name === selected)!;
  const photo = destinationPhotos[selected];
  const published = info[selected];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]" role="region" aria-label="Mapa de destinos">
      <div className="overflow-hidden rounded-[2rem] bg-[#dbeef3] ring-1 ring-black/5">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="group" aria-label="Sudamérica con los destinos">
          {land.map((c, i) => <path key={i} d={c.d} fill={c.home ? "#cfe6d6" : "#f3f1ea"} stroke="#ffffff" strokeWidth="1.2" />)}
          {pins.map((p) => {
            const on = p.name === selected;
            const dy = p.side === "up" ? -16 : 28;
            return (
              <g key={p.name} role="button" tabIndex={0} aria-pressed={on} aria-label={`Ver ${p.name}`} className="cursor-pointer outline-none"
                onClick={() => setSelected(p.name)} onMouseEnter={() => setSelected(p.name)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(p.name); } }}>
                <circle cx={p.x} cy={p.y} r="22" fill="transparent" />
                {on && <circle cx={p.x} cy={p.y} r="10" fill="var(--color-accent)" className="map-pulse" />}
                <circle cx={p.x} cy={p.y} r={on ? 10 : 7} fill={on ? "var(--color-accent)" : "#123d2b"} stroke="#fff" strokeWidth="3" className="transition-all" />
                <text x={p.x} y={p.y + dy} textAnchor={p.x > width * 0.7 ? "end" : "middle"} fontSize="21" fontWeight={on ? 800 : 600}
                  fill="#17231c" stroke="#fff" strokeWidth="5" paintOrder="stroke">{p.name}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <article key={selected} className="pop relative isolate flex min-h-96 flex-col justify-end overflow-hidden rounded-[2rem] p-6 text-white sm:p-8" aria-live="polite">
        <Image src={photo.src} alt={photo.place} fill sizes="(min-width: 1024px) 45vw, 100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
        <p className="text-sm font-semibold text-accent-ink">{pin.area}</p>
        <h3 className="text-4xl font-bold tracking-tight">{selected}</h3>
        {published?.description && <p className="mt-2 text-white/90">{published.description}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          {published && <Link href={published.href} className="btn-web !bg-white">Ver paquete</Link>}
          {number && <a className="btn-web" target="_blank" rel="noopener" href={whatsappLink(number, `Hola New Travel, quiero información sobre ${selected}.`)}>Consultar por WhatsApp</a>}
        </div>
        {photo.license && <p className="mt-3 text-[11px] text-white/60">Foto: {photo.author} · {photo.place}</p>}
      </article>

      <ul className="flex flex-wrap gap-2 lg:col-span-2">
        {pins.map((p) => (
          <li key={p.name}><button type="button" aria-pressed={p.name === selected} onClick={() => setSelected(p.name)}
            className={p.name === selected ? "btn !rounded-full" : "btn-ghost !rounded-full"}>{p.name}</button></li>
        ))}
      </ul>
    </div>
  );
}
