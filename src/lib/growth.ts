export const metrics = {
  sales_ars: { label: "Ventas ($)", currency: "ARS" }, collected_ars: { label: "Cobros ($)", currency: "ARS" },
  sales_usd: { label: "Ventas (US$)", currency: "USD" }, collected_usd: { label: "Cobros (US$)", currency: "USD" },
  reservations: { label: "Reservas", currency: null }, passengers: { label: "Pasajeros nuevos", currency: null },
} as const;
export type Metric = keyof typeof metrics;
export type Month = { month: string } & Record<Metric, number>;

/** Últimos `size` meses contra los `size` inmediatamente anteriores, mes a mes. */
export function compare(series: Month[], metric: Metric, size: number) {
  const current = series.slice(-size);
  const previous = series.slice(-size * 2, -size);
  const sum = (list: Month[]) => list.reduce((total, m) => total + Math.round(Number(m[metric]) * 100), 0) / 100;
  const total = sum(current), before = sum(previous);
  return {
    total, before,
    // Sin base de comparación no se muestra un porcentaje: sería un crecimiento inventado.
    change: before === 0 ? null : Math.round(((total - before) / before) * 100),
    points: current.map((m, i) => ({ month: m.month, value: Number(m[metric]), previousMonth: previous[i]?.month ?? "", previous: Number(previous[i]?.[metric] ?? 0) })),
  };
}
