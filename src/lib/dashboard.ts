import { addDays } from "@/lib/calendar";

export type Change = { pct: number; up: boolean } | null;

/** Sin un mes anterior con datos no se muestra porcentaje. */
export function change(current: number, previous: number): Change {
  if (!previous) return null;
  const pct = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return { pct: Math.abs(pct), up: pct >= 0 };
}

/** Los 7 días que terminan hoy, sumando los valores de cada fecha. */
export function lastSevenDays(today: string, rows: { date: string; value: number }[]) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, value: rows.filter((r) => r.date === date).reduce((s, r) => s + Math.round(r.value * 100), 0) / 100 };
  });
}

/** Posición de una salida dentro de la ventana del cronograma, en porcentaje. */
export function bar(start: string, days: number, departure: string, ret: string) {
  const offset = (d: string) => Math.round((Date.parse(d) - Date.parse(start)) / 86_400_000);
  const from = Math.max(0, offset(departure)), to = Math.min(days, offset(ret) + 1);
  if (to <= 0 || from >= days) return null;
  return { left: (from / days) * 100, width: (Math.max(1, to - from) / days) * 100 };
}
