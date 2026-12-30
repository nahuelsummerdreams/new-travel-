"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";

export type Step = { target?: string; title: string; text: string; adminOnly?: boolean };
const panelSteps: Step[] = [
  { title: "Te doy la bienvenida", text: "En un minuto te muestro lo principal. Podés salir cuando quieras." },
  { target: "menu", title: "El menú", text: "Desde acá vas a todas las secciones. En el celular está abajo, al alcance del pulgar." },
  { target: "nuevo", title: "Accesos rápidos", text: "Los botones grandes: cargar, consultar y cobrar en un toque." },
  { target: "buscar", title: "Buscador", text: "Escribí un nombre, DNI, salida o paquete y lo encontrás en segundos." },
  { target: "alertas", title: "Alertas", text: "Saldos, cuotas vencidas, documentos pendientes e interesados para escribir hoy." },
  { target: "indicadores", title: "Los números de hoy", text: "Lo más importante de un vistazo. Tocá una tarjeta para ver el detalle." },
  { target: "cronograma", title: "Cronograma del mes", text: "Cada salida ocupa sus días. Con las flechas cambiás de mes." },
  { target: "crecimiento", title: "Cómo viene creciendo", text: "Ventas, cobros, reservas y pasajeros comparados con el período anterior.", adminOnly: true },
  { target: "asistente", title: "Tu asistente", text: "Cuando tengas una duda, tocá este botón. Desde ahí podés repetir este tutorial." },
];

const webSteps: Step[] = [
  { title: "Te doy la bienvenida a New Travel", text: "Te muestro en un minuto cómo encontrar tu viaje. Podés salir cuando quieras." },
  { target: "w-buscar", title: "Buscá tu salida", text: "Elegí destino y mes para ver las fechas disponibles." },
  { target: "w-armar", title: "Armá tu viaje", text: "Elegí destino, cuántos son y cuándo. Nos llega todo armado por WhatsApp." },
  { target: "w-destinos", title: "Destinos", text: "Tocá el corazón para guardar los que te gusten y consultarlos juntos." },
  { target: "w-antes", title: "Antes de viajar", text: "Documentos a tener en cuenta y una lista para armar la valija." },
  { target: "w-whatsapp", title: "Contactanos", text: "Tocá Quiero contactarme: tres datos y te respondemos por WhatsApp." },
  { target: "w-asistente", title: "Tu asistente", text: "Si tenés dudas, tocá acá. También podés repetir este recorrido." },
];

const visible = (target?: string) => target
  ? [...document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)].find((e) => e.getClientRects().length > 0 && e.offsetHeight > 0)
  : undefined;

/** Recorrido guiado: ilumina cada parte de la pantalla y la explica. */
export function Tour({ isAdmin = false, area = "panel" }: { isAdmin?: boolean; area?: "panel" | "web" }) {
  const router = useRouter();
  const path = usePathname();
  const home = area === "web" ? "/" : "/panel";
  const list = (area === "web" ? webSteps : panelSteps).filter((s) => isAdmin || !s.adminOnly);
  const [index, setIndex] = useState<number | null>(null);
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const step = index === null ? null : list[index];

  useEffect(() => {
    const start = () => { if (path !== home) router.push(home); setIndex(0); };
    window.addEventListener("nt-tutorial", start);
    return () => window.removeEventListener("nt-tutorial", start);
  }, [path, router, home]);

  useLayoutEffect(() => {
    if (!step) return;
    const place = () => {
      const el = visible(step.target);
      const r = el?.getBoundingClientRect();
      setBox(r ? { top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 } : null);
    };
    const target = visible(step.target);
    // Lo que no entra en la pantalla se muestra desde arriba.
    target?.scrollIntoView({ block: target.offsetHeight > window.innerHeight * 0.55 ? "start" : "center", behavior: "instant" });
    place();
    const timer = setInterval(place, 250);
    return () => clearInterval(timer);
  }, [step, path]);

  if (index === null || !step) return null;
  const last = index === list.length - 1;
  const close = () => { setIndex(null); window.scrollTo({ top: 0 }); };
  // La tarjeta va del lado contrario a lo que está iluminado, para no taparlo.
  const low = box ? box.top + box.height / 2 > window.innerHeight / 2 : false;

  return (
    <div role="dialog" aria-modal="true" aria-label="Tutorial" className="fixed inset-0 z-[60] print:hidden" onKeyDown={(e) => e.key === "Escape" && close()}>
      {box ? <div aria-hidden className="absolute rounded-2xl ring-4 ring-accent transition-all duration-300" style={{ ...box, boxShadow: "0 0 0 9999px rgba(10,30,20,.72)" }} />
        : <div aria-hidden className="absolute inset-0 bg-[rgba(10,30,20,.72)]" />}
      <div key={index} className={`pop absolute inset-x-3 mx-auto max-w-sm rounded-3xl bg-white p-5 text-slate-800 shadow-2xl ${!box ? "top-1/3" : low ? "top-6" : "bottom-24 lg:bottom-6"}`}>
        <p className="text-xs font-bold text-accent-ink">Paso {index + 1} de {list.length}</p>
        <h2 className="mt-1 text-lg font-bold">{step.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" className="mr-auto text-sm font-semibold text-slate-500 hover:underline" onClick={close}>Salir</button>
          {index > 0 && <button type="button" className="btn-ghost" onClick={() => setIndex(index - 1)}>Atrás</button>}
          <button type="button" autoFocus className="btn" onClick={() => (last ? close() : setIndex(index + 1))}>{last ? "Terminar" : "Siguiente"}</button>
        </div>
      </div>
    </div>
  );
}
