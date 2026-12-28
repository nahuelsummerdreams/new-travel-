export const cashKind = { payment: "Pago de pasajero", income: "Otro ingreso", expense: "Egreso", refund: "Devolución", adjustment_in: "Ajuste a favor", adjustment_out: "Ajuste en contra" } as const;
export type CashRow = {
  id: string; source: "payment" | "cash"; kind: keyof typeof cashKind; moved_on: string; currency: "ARS" | "USD";
  method: "cash" | "transfer" | "card" | "other"; signed: string; voided_at: string | null; void_reason: string | null;
  reservation_id: string | null; concept: string;
};
