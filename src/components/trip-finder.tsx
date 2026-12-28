"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { destinationPhotos } from "@/lib/destinations";
import { whatsappLink } from "@/lib/site";

const steps = [
  { key: "plan", question: "¿Qué tenés ganas de vivir?", options: [["mar", "🌊", "Mar y arena"], ["montana", "🏔️", "Lagos y montaña"], ["cerca", "⛰️", "Escapada cercana"]] },
  { key: "con", question: "¿Con quién viajás?", options: [["amigos", "🎉", "Con amigos"], ["pareja", "💛", "En pareja"], ["familia", "👨‍👩‍👧", "En familia"], ["solo", "🎒", "Solo, a sumarme"]] },
  { key: "cuando", question: "¿Para cuándo?", options: [["en verano", "☀️", "Verano"], ["en vacaciones de invierno", "❄️", "Invierno"], ["en un fin de semana largo", "📅", "Finde largo"], ["sin fecha definida", "🤔", "Todavía no sé"]] },
] as const;

const byPlan: Record<string, string[]> = { mar: ["Florianópolis", "Camboriú", "San Bernardo"], montana: ["Bariloche"], cerca: ["Carlos Paz", "San Bernardo"] };

export function TripFinder({ number, withTrips }: { number: string | null; withTrips: string[] }) {
  const [answers, setAnswers] = useState<{ value: string; label: string }[]>([]);
  const step = steps[answers.length];
  const companions = answers[1]?.label.toLowerCase() ?? "";
  const when = answers[2]?.value ?? "";
  const results = answers.length === steps.length ? byPlan[answers[0].value] : [];

  return (
    <section aria-label="Armá tu viaje" className="rounded-[2rem] bg-brand-900 p-6 text-white sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold tracking-[0.3em] text-accent uppercase">Armá tu viaje</p>
        <div className="flex gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={3} aria-valuenow={answers.length} aria-label="Avance">
          {steps.map((s, i) => <span key={s.key} className={`h-1.5 w-10 rounded-full transition-colors duration-500 ${i < answers.length ? "bg-accent" : "bg-white/20"}`} />)}
        </div>
      </div>

      {step ? (
        <div key={step.key} className="pop">
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{step.question}</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {step.options.map(([value, icon, label]) => (
              <button key={value} type="button" onClick={() => setAnswers([...answers, { value, label }])}
                className="group flex items-center gap-3 rounded-2xl bg-white/10 p-4 text-left font-semibold ring-1 ring-white/10 transition hover:-translate-y-1 hover:bg-white hover:text-brand-900">
                <span aria-hidden className="text-3xl transition-transform group-hover:scale-125">{icon}</span>{label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="pop" aria-live="polite">
          <h2 className="mt-4 text-3xl font-bold tracking-tight">Mirá lo que va con vos</h2>
          <p className="mt-1 text-brand-100">{answers[0].label} · {companions} · {answers[2].label.toLowerCase()}</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {results.map((name) => {
              const photo = destinationPhotos[name];
              return (
                <li key={name} className="relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl p-4">
                  <Image src={photo.src} alt={photo.place} fill sizes="(min-width: 640px) 30vw, 100vw" className="-z-20 object-cover" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 to-transparent" />
                  <p className="text-2xl font-bold">{name}</p>
                  {photo.license && <p className="text-[11px] text-white/60">Foto: {photo.author}</p>}
                  {number && <a className="btn-web mt-3" target="_blank" rel="noopener"
                    href={whatsappLink(number, `Hola New Travel, quiero viajar a ${name} ${companions}, ${when}. ¿Qué opciones tienen?`)}>Quiero este</a>}
                  {withTrips.includes(name) && <Link className="mt-2 text-center text-sm underline" href={`/salidas?destino=${encodeURIComponent(name)}`}>Ver salidas publicadas</Link>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {answers.length > 0 && (
        <button type="button" className="mt-6 text-sm text-brand-100 underline" onClick={() => setAnswers(step ? answers.slice(0, -1) : [])}>
          {step ? "← Volver" : "Empezar de nuevo"}
        </button>
      )}
    </section>
  );
}
