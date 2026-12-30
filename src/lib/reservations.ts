export const reservationStatus = {
  pending: "Pendiente", reserved: "Reservada", confirmed: "Confirmada", cancelled: "Cancelada", finished: "Finalizada",
} as const;
export type ReservationStatus = keyof typeof reservationStatus;
export const paymentMethod = { cash: "Efectivo", transfer: "Transferencia", card: "Tarjeta", other: "Otro" } as const;
export const paymentKind = { deposit: "Seña", installment: "Pago" } as const;

/** Precio de lista × pasajeros, operando en centavos para no arrastrar errores de coma flotante. */
export const listPrice = (pricePerPassenger: number | string, passengers: number) =>
  (Math.round(Number(pricePerPassenger) * 100) * passengers) / 100;

export const receiptCode = (n: number) => String(n).padStart(8, "0");

/** Código que se le da al pasajero. Sale del número correlativo de la reserva. */
export const reservationCode = (n: number) => `NT-${String(n).padStart(5, "0")}`;

/** Acepta "NT-00012", "nt12", "#12", "N.º 12" o "12". Un DNI tiene más dígitos. */
export function parseReservationCode(q: string): number | null {
  const m = /^\s*(?:nt\s*-?\s*|#|n\.?º?\s*)?0*(\d{1,5})\s*$/i.exec(q);
  return m ? Number(m[1]) : null;
}
