import { z } from "zod";

export const packageStatus = { draft: "Borrador", active: "Activo", archived: "Archivado" } as const;
export const tripStatus = {
  draft: "Borrador", preparing: "En preparación", confirmed: "Confirmado", in_progress: "En curso",
  finished: "Finalizado", cancelled: "Cancelado",
} as const;
export type TripStatus = keyof typeof tripStatus;

/** El estado avanza solo con las fechas: confirmada o en preparación pasa a "En curso" y luego a "Finalizado". */
export function effectiveTripStatus(t: { status: TripStatus; departure_date: string; return_date: string }, today: string): TripStatus {
  if (t.status !== "confirmed" && t.status !== "preparing") return t.status;
  if (today > t.return_date) return "finished";
  return today >= t.departure_date ? "in_progress" : t.status;
}

/** Acepta importes como se escriben en Argentina (1.200.000,50) y devuelve texto para numeric. */
export function parseAmount(input: string): string | null {
  let v = input.trim().replace(/[$\s]/g, "");
  if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, "");
  return /^\d{1,12}(\.\d{1,2})?$/.test(v) ? v : null;
}

const text = (max: number) => z.string().trim().max(max, "Hay un campo demasiado largo.").transform((v) => v || null);
const list = z.string().max(3000).transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean));
const amount = (message: string) => z.string().transform((v, ctx) => {
  const parsed = parseAmount(v);
  if (parsed === null) ctx.addIssue({ code: "custom", message });
  return parsed as string;
});
const whole = (message: string, max: number) => z.coerce.number().int(message).min(1, message).max(max, message);
const date = (message: string) => z.iso.date(message);
const time = z.string().transform((v) => v || null);
const checkbox = z.literal("on").optional().transform(Boolean);
const currency = z.enum(["ARS", "USD"]);

export const packageSchema = z.object({
  name: z.string().trim().min(2, "Falta el nombre comercial.").max(120),
  destination: z.string().trim().min(2, "Falta el destino.").max(80),
  description: text(3000), transport: text(120), hotel: text(120), meal_plan: text(120),
  included: list, excluded: list, terms: text(3000), notes: text(1000),
  duration_days: z.union([z.literal("").transform(() => null), whole("Duración inválida.", 365)]),
  reference_price: z.union([z.literal("").transform(() => null), amount("Precio de referencia inválido.")]),
  currency,
  status: z.enum(["draft", "active", "archived"]),
  published: checkbox, featured: checkbox, is_offer: checkbox,
}).refine((p) => !p.published || p.status === "active", "Solo un paquete Activo puede publicarse.");

export const tripSchema = z.object({
  package_id: z.guid("Elegí un paquete."),
  name: z.string().trim().min(2, "Falta el nombre de la salida.").max(120),
  departure_date: date("Falta la fecha de salida."), return_date: date("Falta la fecha de regreso."),
  departure_time: time, return_time: time,
  meeting_point: text(160), transport: text(120), hotel: text(120), coordinator: text(100), notes: text(1000),
  capacity: whole("La capacidad debe ser un número entre 1 y 1000.", 1000),
  price_per_passenger: amount("Precio por pasajero inválido."),
  currency,
  status: z.enum(["draft", "preparing", "confirmed", "in_progress", "finished", "cancelled"]),
  published: checkbox,
})
  .refine((t) => t.return_date >= t.departure_date, "El regreso no puede ser anterior a la salida.")
  .refine((t) => !t.published || !["draft", "cancelled"].includes(t.status), "Una salida en borrador o cancelada no puede publicarse.");
