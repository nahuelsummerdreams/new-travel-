"use client";

import { MessageCircle, X } from "lucide-react";
import { useRef, useState } from "react";
import { whatsappLink } from "@/lib/site";

/** "Quiero contactarme": tres datos y el mensaje sale armado por WhatsApp. No se guarda nada en el sitio. */
export function ContactButton({ number, destinations }: { number: string; destinations: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [people, setPeople] = useState(2);
  const message = ["Hola New Travel, quiero contactarme.", name.trim() && `Soy ${name.trim()}.`,
    destination ? `Me interesa ${destination}.` : "Todavía no decidí el destino.", `Somos ${people}.`].filter(Boolean).join(" ");
  return (
    <>
      <button type="button" data-tour="w-whatsapp" onClick={() => dialog.current?.showModal()}
        className="btn-web fixed right-4 bottom-4 z-30 flex items-center gap-2 !rounded-full !py-3 shadow-2xl transition active:scale-95">
        <MessageCircle size={18} aria-hidden /> Quiero contactarme
      </button>
      <dialog ref={dialog} aria-labelledby="contacto-titulo" onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl p-0 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div><h2 id="contacto-titulo" className="text-2xl font-bold tracking-tight">Hablemos de tu viaje</h2>
              <p className="text-sm text-slate-600">Tres datos y te respondemos por WhatsApp.</p></div>
            <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-slate-100"><X size={18} aria-hidden /></button>
          </div>
          <div><label className="label" htmlFor="c-nombre">Tu nombre</label>
            <input className="input" id="c-nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="given-name" /></div>
          <div><label className="label" htmlFor="c-destino">¿A dónde querés ir?</label>
            <select className="input" id="c-destino" value={destination} onChange={(e) => setDestination(e.target.value)}>
              <option value="">Todavía no sé</option>
              {destinations.map((d) => <option key={d}>{d}</option>)}
            </select></div>
          <div className="flex items-center justify-between gap-3">
            <span className="label !mb-0" id="c-cuantos">¿Cuántos viajan?</span>
            <div role="group" aria-labelledby="c-cuantos" className="flex items-center gap-3">
              <button type="button" aria-label="Uno menos" onClick={() => setPeople(Math.max(1, people - 1))} className="grid size-10 place-items-center rounded-full border border-slate-300 text-xl">−</button>
              <output className="w-6 text-center text-lg font-bold">{people}</output>
              <button type="button" aria-label="Uno más" onClick={() => setPeople(Math.min(60, people + 1))} className="grid size-10 place-items-center rounded-full border border-slate-300 text-xl">+</button>
            </div>
          </div>
          <a className="btn-web block w-full !rounded-full !py-3 text-center" target="_blank" rel="noopener" href={whatsappLink(number, message)}
            onClick={() => dialog.current?.close()}>Enviar por WhatsApp</a>
        </div>
      </dialog>
    </>
  );
}
