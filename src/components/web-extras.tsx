"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowUp, Heart, X } from "lucide-react";
import { whatsappLink } from "@/lib/site";

// Favoritos guardados solo en el dispositivo del visitante.
const KEY = "nt-favoritos";
const subscribe = (fn: () => void) => { window.addEventListener(KEY, fn); window.addEventListener("storage", fn); return () => { window.removeEventListener(KEY, fn); window.removeEventListener("storage", fn); }; };
const read = () => localStorage.getItem(KEY) ?? "[]";
const parse = (v: string): string[] => { try { const x = JSON.parse(v); return Array.isArray(x) ? x.filter((i) => typeof i === "string") : []; } catch { return []; } };
const useFavorites = () => parse(useSyncExternalStore(subscribe, read, () => "[]"));
const save = (list: string[]) => { localStorage.setItem(KEY, JSON.stringify(list)); window.dispatchEvent(new Event(KEY)); };

export function FavoriteButton({ name }: { name: string }) {
  const list = useFavorites();
  const on = list.includes(name);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
      onClick={() => save(on ? list.filter((n) => n !== name) : [...list, name])}
      className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-white/90 shadow-lg transition hover:scale-110 active:scale-90">
      <Heart size={20} aria-hidden className={on ? "pop fill-red-600 text-red-600" : "text-slate-700"} />
    </button>
  );
}

export function FavoritesBar({ number }: { number: string | null }) {
  const list = useFavorites();
  if (!list.length || !number) return null;
  return (
    <div role="status" className="slide-in fixed bottom-4 left-3 z-30 flex max-w-[calc(100vw-15rem)] sm:max-w-none items-center gap-2 rounded-full bg-white py-1.5 pr-2 pl-4 text-sm shadow-2xl ring-1 ring-black/10">
      <Heart size={16} aria-hidden className="shrink-0 fill-red-600 text-red-600" />
      <a className="min-w-0 truncate font-bold text-brand-900 underline" target="_blank" rel="noopener"
        href={whatsappLink(number, `Hola New Travel, me interesan estos viajes: ${list.join(", ")}. ¿Me pasan información?`)}>Mis favoritos ({list.length})</a>
      <button type="button" aria-label="Vaciar favoritos" className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-slate-100" onClick={() => save([])}><X size={14} aria-hidden /></button>
    </div>
  );
}

/** Barra de avance de lectura y botón para volver arriba. */
export function ScrollHelpers() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => { const max = document.documentElement.scrollHeight - innerHeight; setProgress(max > 0 ? scrollY / max : 0); };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return (
    <>
      <div aria-hidden className="fixed top-0 left-0 z-50 h-1 bg-accent" style={{ width: `${progress * 100}%` }} />
      {progress > 0.25 && (
        <button type="button" aria-label="Volver arriba" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
          className="pop fixed right-4 bottom-36 z-30 grid size-11 place-items-center rounded-full bg-white text-brand-900 shadow-xl ring-1 ring-black/10 active:scale-90"><ArrowUp size={20} aria-hidden /></button>
      )}
    </>
  );
}
