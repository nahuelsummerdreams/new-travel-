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
