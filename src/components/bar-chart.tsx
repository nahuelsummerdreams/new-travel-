/** Barras horizontales de una sola serie: el valor va escrito, así que también funciona como tabla. */
export function BarChart({ title, data }: { title: string; data: { label: string; value: number; display: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <section className="card break-inside-avoid" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {data.length === 0 ? <p className="mt-2 text-sm text-slate-500">Sin datos en el período.</p> : (
        <ul className="mt-3 space-y-2">
          {data.map((d) => (
            <li key={d.label} title={`${d.label}: ${d.display}`} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3 text-sm">
              <span className="truncate text-slate-600">{d.label}</span>
              <span aria-hidden className="h-4"><span className="block h-full rounded-r bg-brand-500" style={{ width: `${(d.value / max) * 100}%` }} /></span>
              <span className="text-right tabular-nums">{d.display}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
