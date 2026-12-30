/** Fechas como texto YYYY-MM-DD y aritmética en UTC: sin corrimientos por zona horaria. */
export const views = { anio: "Año", mes: "Mes", semana: "Semana", dia: "Día" } as const;
export type View = keyof typeof views;

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

export function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toDate(value).getTime()) && toIso(toDate(value)) === value
    && value >= "2000-01-01" && value <= "2100-12-31";
}

export function addDays(iso: string, days: number) {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toIso(d);
}

/** Lunes de la semana. */
export const weekStart = (iso: string) => addDays(iso, -((toDate(iso).getUTCDay() + 6) % 7));

export function range(view: View, iso: string): { start: string; end: string } {
  const year = iso.slice(0, 4);
  if (view === "dia") return { start: iso, end: iso };
  if (view === "semana") return { start: weekStart(iso), end: addDays(weekStart(iso), 6) };
  if (view === "anio") return { start: `${year}-01-01`, end: `${year}-12-31` };
  // Grilla mensual: semanas completas que cubren el mes.
  const first = `${iso.slice(0, 7)}-01`;
  const last = addDays(shift("mes", first, 1), -1);
  return { start: weekStart(first), end: addDays(weekStart(last), 6) };
}

/** Fecha ancla del período anterior o siguiente. */
export function shift(view: View, iso: string, step: 1 | -1) {
  if (view === "dia") return addDays(iso, step);
  if (view === "semana") return addDays(iso, 7 * step);
  const d = toDate(`${iso.slice(0, 7)}-01`);
  if (view === "mes") d.setUTCMonth(d.getUTCMonth() + step);
  else d.setUTCFullYear(d.getUTCFullYear() + step);
  return toIso(d);
}

export function days(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export type Phase = "salida" | "regreso" | "ida-y-vuelta" | "viajando";

export function phaseOn(trip: { departure_date: string; return_date: string }, day: string): Phase | null {
  if (day < trip.departure_date || day > trip.return_date) return null;
  if (day === trip.departure_date) return day === trip.return_date ? "ida-y-vuelta" : "salida";
  return day === trip.return_date ? "regreso" : "viajando";
}

export function label(view: View, iso: string) {
  const format = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...options }).format(toDate(date));
  if (view === "anio") return iso.slice(0, 4);
  if (view === "mes") return format(iso, { month: "long", year: "numeric" });
  if (view === "dia") return format(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const { start, end } = range("semana", iso);
  return `${format(start, { day: "numeric", month: "short" })} – ${format(end, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** Reparte los viajes en renglones para que no se pisen. Cada día tiene dos mitades: un viaje termina
 *  en la primera y el siguiente ingresa en la segunda, así que pueden compartir renglón. */
export function lanes<T extends { departure_date: string; return_date: string }>(trips: T[]): { trip: T; lane: number }[] {
  const ends: { day: string; full: boolean }[] = [];
  return [...trips].sort((a, b) => a.departure_date.localeCompare(b.departure_date)).map((trip) => {
    const full = trip.departure_date === trip.return_date; // ida y vuelta en el día: ocupa el día entero
    let lane = ends.findIndex((e) => e.day < trip.departure_date || (e.day === trip.departure_date && !e.full && !full));
    if (lane === -1) lane = ends.length;
    ends[lane] = { day: trip.return_date, full };
    return { trip, lane };
  });
}

/** Parte de un viaje que cae en una semana, en medios días (columnas 1 a 14):
 *  ingresa en la segunda mitad del primer día y termina en la primera mitad del último. */
export function weekSegment(weekStartDay: string, departure: string, ret: string) {
  const offset = (d: string) => Math.round((Date.parse(d) - Date.parse(weekStartDay)) / 86_400_000);
  const from = offset(departure), to = offset(ret);
  if (to < 0 || from > 6) return null;
  const full = departure === ret;
  return {
    colStart: from < 0 ? 1 : from * 2 + (full ? 1 : 2),
    colEnd: to > 6 ? 15 : to * 2 + (full ? 3 : 2),
    starts: from >= 0, ends: to <= 6,
  };
}
