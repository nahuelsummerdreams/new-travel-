import Link from "next/link";

export type Step = { label: string; detail: string; done: boolean; href?: string; action?: string };

/** Guía para quien atiende: qué falta para dejar la reserva completa. */
export function ReservationSteps({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <section className="card" aria-label="Qué falta">
      <h2 className="font-semibold">Qué falta <span className="text-sm font-normal text-slate-500">· {done} de {steps.length} listos</span></h2>
      <ul className="mt-2 divide-y divide-slate-100 text-sm">
        {steps.map((s) => (
          <li key={s.label} className="flex flex-wrap items-center gap-3 py-2">
            <span aria-hidden className={`grid size-6 place-items-center rounded-full text-xs font-bold ${s.done ? "bg-brand-500 text-white" : "bg-orange-100 text-orange-900"}`}>{s.done ? "✓" : "!"}</span>
            <span className="min-w-0 flex-1"><strong>{s.label}</strong><span className="sr-only">{s.done ? " (listo)" : " (pendiente)"}</span><span className="block text-slate-500">{s.detail}</span></span>
            {!s.done && s.href && <Link className="btn-ghost !py-1" href={s.href}>{s.action}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}
