"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { findTopic, panelTopics, suggestions, webTopics, type Topic } from "@/lib/assistant";
import { sectionAt, sectionsFor, sectionTopic } from "@/lib/sections";
import { whatsappLink } from "@/lib/site";

export function Assistant({ area, isAdmin = false, whatsapp = null, name }: { area: "web" | "panel"; isAdmin?: boolean; whatsapp?: string | null; name?: string }) {
  const own = area === "web" ? webTopics : panelTopics.filter((t) => isAdmin || !t.adminOnly);
  const guide = area === "panel" ? sectionsFor(isAdmin).map(sectionTopic) : [];
  const topics = [...own, ...guide];
  const path = usePathname();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [log, setLog] = useState<{ asked: string; topic: Topic | null }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  // Bienvenida una sola vez por visita, solo en el inicio del panel.
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    if (path !== (area === "web" ? "/" : "/panel") || sessionStorage.getItem("nt-bienvenida")) return;
    const timer = setTimeout(() => setWelcome(true), 4200);
    return () => clearTimeout(timer);
  }, [area, path]);
  const seen = () => { setWelcome(false); sessionStorage.setItem("nt-bienvenida", "1"); };
  const tour = () => { seen(); setOpen(false); window.dispatchEvent(new Event("nt-tutorial")); };
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [log]);

  const ask = (asked: string, topic = findTopic(topics, asked)) => { setLog((l) => [...l, { asked, topic }]); setText(""); };
  const position = area === "web" ? "bottom-20" : "bottom-20 lg:bottom-4";

  const avatar = (size: number) => <Image src="/logo.png" alt="" width={size} height={size} className="shrink-0 rounded-full bg-white ring-2 ring-accent" />;

  if (!open) {
    return (
      <>
        {welcome && path === (area === "web" ? "/" : "/panel") && (
          <div role="status" className="slide-in fixed right-3 bottom-36 z-40 w-[min(20rem,calc(100vw-1.5rem))] rounded-3xl rounded-br-sm bg-white p-4 text-sm text-slate-800 shadow-2xl ring-1 ring-black/10 lg:bottom-20 print:hidden">
            <div className="flex items-start gap-3">{avatar(40)}<p><strong className="block">¡Hola{name ? `, ${name}` : ""}! Te doy la bienvenida{area === "web" ? " a New Travel" : ""}.</strong>{area === "web" ? "Soy tu asistente. ¿Te muestro cómo encontrar tu viaje?" : "Soy tu asistente. ¿Te muestro cómo funciona el sistema?"}</p></div>
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn flex-1" onClick={tour}>{area === "web" ? "Recorrer la página" : "Ver tutorial"}</button>
              <button type="button" className="btn-ghost" onClick={seen}>Ahora no</button>
            </div>
          </div>
        )}
        <button type="button" data-tour={area === "web" ? "w-asistente" : "asistente"} onClick={() => { seen(); setOpen(true); }} aria-label="Abrir New Asistente"
          className={`fixed right-4 ${position} z-40 flex items-center gap-2 rounded-full bg-brand-900 p-1.5 text-sm font-bold text-white shadow-xl transition hover:scale-105 active:scale-95 sm:pr-4 print:hidden`}>
          {avatar(44)} <span className="hidden sm:inline">Asistente</span>
        </button>
      </>
    );
  }
  return (
    <section role="dialog" aria-label="New Asistente" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="fixed right-3 bottom-3 z-50 flex max-h-[80vh] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl bg-white text-sm text-slate-800 shadow-2xl ring-1 ring-black/10 print:hidden">
      <header className="flex items-center justify-between bg-brand-900 px-4 py-3 text-white">
        <div className="flex items-center gap-3">{avatar(40)}<p className="font-bold">New Asistente<span className="block text-xs font-normal text-brand-100">Guía automática</span></p></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente" className="text-xl">×</button>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        <p className="rounded-2xl rounded-tl-sm bg-slate-100 p-3">{area === "web" ? "¡Hola! Te ayudo a encontrar tu viaje. ¿Qué querés saber?" : `¡Hola${name ? `, ${name}` : ""}! Te explico cómo usar el panel. ¿Qué querés hacer?`}</p>
        <button type="button" onClick={tour} className="btn w-full">▶ {area === "web" ? "Recorrer la página" : "Ver tutorial guiado"}</button>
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
        {area === "panel" && (() => {
          const here = sectionAt(path);
          return here && log.length === 0 ? (
            <div className="rounded-2xl border border-brand-500/30 p-3">
              <p className="text-xs font-bold text-accent-ink uppercase">Estás en {here.title}</p>
              <p>{here.text}</p><p className="mt-1 text-slate-500">{here.how}</p>
            </div>
          ) : null;
        })()}
        {area === "panel" && (
          <div>
            <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="text-xs font-bold text-brand-600 underline">{all ? "Ocultar secciones" : "Explicame cada sección"}</button>
            {all && (
              <div className="pop mt-2 grid grid-cols-2 gap-1.5">
                {guide.map((t) => <button key={t.id} type="button" onClick={() => { ask(t.question, t); setAll(false); }} className="rounded-lg bg-slate-100 px-2 py-2 text-left text-xs font-semibold hover:bg-brand-100">{t.question.slice("¿Para qué sirve ".length, -1)}</button>)}
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {suggestions(own, path).map((t) => (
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
