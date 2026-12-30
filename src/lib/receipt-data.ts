import "server-only";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { paymentKind, paymentMethod, receiptCode, reservationCode } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";

type Person = { id: string; first_name: string; last_name: string; dni: string; phone: string | null };
type Data = {
  number: number; total_price: number; currency: Currency;
  trips: { name: string; departure_date: string };
  holder: Person;
  reservation_passengers: { passengers: { first_name: string; last_name: string } }[];
  payments: { id: string; amount: number; kind: keyof typeof paymentKind; method: keyof typeof paymentMethod; paid_on: string; receipt_number: number; voided_at: string | null }[];
};

/** Todo lo que lleva un recibo, para la pantalla y para el PDF. RLS limita a la propia agencia. */
export async function loadReceipt(reservationId: string, paymentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("reservations")
    .select("number, total_price, currency, trips(name, departure_date), holder:passengers!reservations_organization_id_holder_passenger_id_fkey(id, first_name, last_name, dni, phone), reservation_passengers(passengers(first_name, last_name)), payments(id, amount, kind, method, paid_on, receipt_number, voided_at)")
    .eq("id", reservationId).maybeSingle<Data>();
  if (error) throw new Error("No se pudo leer el comprobante.");
  const payment = data?.payments.find((p) => p.id === paymentId);
  if (!data || !payment) return null;
  // Saldo al momento de este comprobante: pagos vigentes emitidos hasta él, en centavos.
  const paid = data.payments.filter((p) => !p.voided_at && p.receipt_number <= payment.receipt_number)
    .reduce((sum, p) => sum + Math.round(Number(p.amount) * 100), 0) / 100;
  const balance = formatMoney((Math.round(Number(data.total_price) * 100) - Math.round(paid * 100)) / 100, data.currency);
  const code = reservationCode(data.number);
  const rows: [string, string][] = [
    ["Recibimos de", `${data.holder.first_name} ${data.holder.last_name} · DNI ${data.holder.dni}`],
    ["Reserva", code],
    ["Concepto", `${paymentKind[payment.kind]} · ${data.trips.name} (${formatDate(data.trips.departure_date)})`],
    ["Medio de pago", paymentMethod[payment.method]],
    ["Precio total", formatMoney(data.total_price, data.currency)],
    ["Abonado a la fecha", formatMoney(paid, data.currency)],
  ];
  const amount = formatMoney(payment.amount, data.currency);
  return {
    number: receiptCode(payment.receipt_number), date: formatDate(payment.paid_on), amount, voided: !!payment.voided_at, rows, balance, code,
    phone: data.holder.phone,
    passengers: data.reservation_passengers.map((x) => `${x.passengers.last_name}, ${x.passengers.first_name}`).sort((a, b) => a.localeCompare(b, "es")),
    message: `Hola ${data.holder.first_name}, te mandamos tu recibo de New Travel. Recibimos ${amount} por la reserva ${code} (${data.trips.name}, sale el ${formatDate(data.trips.departure_date)}). Saldo pendiente: ${balance}.`,
  };
}
