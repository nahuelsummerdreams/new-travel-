export type Currency = "ARS" | "USD";
export const TIMEZONE = "America/Argentina/Buenos_Aires";

/** Los importes llegan como texto desde PostgreSQL (numeric) y solo se convierten para mostrarlos. */
export function formatMoney(value: string | number, currency: Currency) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
}

/** Fecha sin hora (YYYY-MM-DD): se formatea en UTC para que no se corra un día. */
export function formatDate(date: string) {
  return new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: TIMEZONE })
    .format(new Date(iso));
}

export function todayInArgentina(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(now);
}
