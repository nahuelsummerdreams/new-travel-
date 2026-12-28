"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { findTopic, panelTopics, suggestions, webTopics, type Topic } from "@/lib/assistant";
import { whatsappLink } from "@/lib/site";

export function Assistant({ area, isAdmin = false, whatsapp = null }: { area: "web" | "panel"; isAdmin?: boolean; whatsapp?: string | null }) {
  const topics = area === "web" ? webTopics : panelTopics.filter((t) => isAdmin || !t.adminOnly);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [log, setLog] = useState<{ asked: string; topic: Topic | null }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [log]);

  const ask = (asked: string, topic = findTopic(topics, asked)) => { setLog((l) => [...l, { asked, topic }]); setText(""); };
  const position = area === "web" ? "bottom-20" : "bottom-4";

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label="Abrir New Asistente Digital"
        className={`fixed right-4 ${position} z-40 flex items-center gap-2 rounded-full bg-brand-900 px-4 py-3 text-sm font-bold text-white shadow-xl transition hover:scale-105 print:hidden`}>
        <span aria-hidden className="text-lg text-accent">✦</span> <span className="hidden sm:inline">Asistente</span>
      </button>
    );
  }
  return (
    <section role="dialog" aria-label="New Asistente Digital" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="fixed right-3 bottom-3 z-50 flex max-h-[80vh] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl bg-white text-sm text-slate-800 shadow-2xl ring-1 ring-black/10 print:hidden">
      <header className="flex items-center justify-between bg-brand-900 px-4 py-3 text-white">
        <p className="font-bold"><span aria-hidden className="text-accent">✦</span> New Asistente Digital<span className="block text-xs font-normal text-brand-100">Guía automática</span></p>
        <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente" className="text-xl">×</button>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        <p className="rounded-2xl rounded-tl-sm bg-slate-100 p-3">{area === "web" ? "¡Hola! Te ayudo a encontrar tu viaje. ¿Qué querés saber?" : "¡Hola! Te explico cómo usar el panel. ¿Qué querés hacer?"}</p>
        {log.map((m, i) => (
          <div key={i} className="space-y-2">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-3 py-2 text-white">{m.asked}</p>
            <div className="space-y-1 rounded-2xl rounded-tl-sm bg-slate-100 p-3">
              {m.topic ? m.topic.answer.map((line) => <p key={line}>{line}</p>) : <p>No tengo una respuesta para eso. Probá con una de las opciones{area === "web" ? " o escribinos." : " o consultá a un socio."}</p>}
              {(m.topic?.links?.length || (area === "web" && whatsapp)) && (
                <p className="flex flex-wrap gap-2 pt-2">
                  {m.topic?.links?.map((l) => <Link key={l.href} href={l.href} className="btn-ghost !py-1" onClick={() => setOpen(false)}>{l.label} →</Link>)}
                  {area === "web" && whatsapp && (!m.topic || m.topic.whatsapp) && (
                    <a className="btn-web !py-1" target="_blank" rel="noopener" href={whatsappLink(whatsapp, `Hola New Travel, ${m.topic?.whatsapp ?? `tengo una consulta: ${m.asked}`}.`)}>WhatsApp</a>
                  )}
                </p>
              )}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {suggestions(topics, path).map((t) => (
            <button key={t.id} type="button" onClick={() => ask(t.question, t)} className="rounded-full border border-brand-500/40 px-3 py-1 text-left text-xs font-medium text-brand-600 hover:bg-brand-50">{t.question}</button>
          ))}
        </div>
        <div ref={end} />
      </div>
      <form className="flex gap-2 border-t border-slate-200 p-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text.trim()); }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribí tu pregunta" aria-label="Escribí tu pregunta" maxLength={200} autoFocus />
        <button className="btn">Enviar</button>
      </form>
    </section>
  );
}
