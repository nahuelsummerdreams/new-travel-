import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { isIsoDate } from "@/lib/calendar";
import { cashKind, type CashRow } from "@/lib/cash";
import { toCsv, toPdf, toXlsx } from "@/lib/export";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { paymentMethod, receiptCode, reservationStatus, type ReservationStatus } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";

const titles = { pagos: "Pagos por período", saldos: "Saldos pendientes", reservas: "Reservas por período", caja: "Libro de caja" } as const;
const types = { csv: "text/csv; charset=utf-8", pdf: "application/pdf", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } as const;
type Holder = { last_name: string; first_name: string; dni: string };
const HOLDER = "holder:passengers!reservations_organization_id_holder_passenger_id_fkey(last_name, first_name, dni)";
const name = (h: Holder) => `${h.last_name}, ${h.first_name}`;

export async function GET(request: NextRequest) {
  await requireAdmin();
  const p = request.nextUrl.searchParams;
  const what = p.get("que") as keyof typeof titles, type = p.get("tipo") as keyof typeof types;
  const from = p.get("desde") ?? "", to = p.get("hasta") ?? "";
  if (!(what in titles) || !(type in types) || !isIsoDate(from) || !isIsoDate(to)) return new NextResponse("Pedido inválido", { status: 400 });
  const supabase = await createClient();
  const LIMIT = 1000;
  let headers: string[], body: string[][];
  const fail = () => new NextResponse("No se pudo generar", { status: 502 });

  if (what === "pagos") {
    const { data, error } = await supabase.from("payments").select(`paid_on, amount, currency, method, receipt_number, reservations(number, ${HOLDER})`)
      .is("voided_at", null).gte("paid_on", from).lte("paid_on", to).order("paid_on").limit(LIMIT)
      .returns<{ paid_on: string; amount: number; currency: Currency; method: keyof typeof paymentMethod; receipt_number: number; reservations: { number: number; holder: Holder } }[]>();
    if (error) return fail();
    headers = ["Fecha", "Comprobante", "Reserva", "Titular", "Medio", "Importe"];
    body = data.map((r) => [formatDate(r.paid_on), receiptCode(r.receipt_number), String(r.reservations.number), name(r.reservations.holder), paymentMethod[r.method], formatMoney(r.amount, r.currency)]);
  } else if (what === "caja") {
    const { data, error } = await supabase.from("cash_book").select("*").is("voided_at", null).gte("moved_on", from).lte("moved_on", to).order("moved_on").limit(LIMIT).returns<CashRow[]>();
    if (error) return fail();
    headers = ["Fecha", "Tipo", "Concepto", "Medio", "Importe"];
    body = data.map((r) => [formatDate(r.moved_on), cashKind[r.kind], r.concept, paymentMethod[r.method], formatMoney(r.signed, r.currency)]);
  } else {
    let query = supabase.from("reservations").select(`id, number, status, reserved_at, total_price, currency, trips(name, departure_date), ${HOLDER}`).order("number").limit(LIMIT);
    query = what === "reservas" ? query.gte("reserved_at", `${from}T00:00:00-03:00`).lte("reserved_at", `${to}T23:59:59-03:00`) : query.neq("status", "cancelled");
    const { data, error } = await query.returns<{ id: string; number: number; status: ReservationStatus; total_price: number; currency: Currency; trips: { name: string; departure_date: string }; holder: Holder }[]>();
    if (error) return fail();
    const balances = await supabase.from("reservation_balances").select("reservation_id, paid, balance").limit(LIMIT);
    if (balances.error) return fail();
    const money = new Map(balances.data.map((b) => [b.reservation_id, b]));
    const rows = what === "saldos" ? data.filter((r) => Number(money.get(r.id)?.balance ?? 0) > 0) : data;
    headers = ["Reserva", "Titular", "DNI", "Salida", "Fecha", "Estado", "Total", "Pagado", "Saldo"];
    body = rows.map((r) => [String(r.number), name(r.holder), r.holder.dni, r.trips.name, formatDate(r.trips.departure_date), reservationStatus[r.status],
      formatMoney(r.total_price, r.currency), formatMoney(money.get(r.id)?.paid ?? 0, r.currency),
      r.status === "cancelled" ? "—" : formatMoney(money.get(r.id)?.balance ?? r.total_price, r.currency)]);
  }

  const table = { headers, body, widths: headers.map((h) => (["Titular", "Concepto", "Salida"].includes(h) ? 24 : 13)) };
  const subtitle = `New Travel · ${what === "saldos" ? "A hoy" : `Del ${formatDate(from)} al ${formatDate(to)}`} · ${body.length} filas${body.length >= LIMIT ? " (recortado)" : ""}`;
  const bytes = type === "csv" ? toCsv(table) : type === "xlsx" ? await toXlsx(titles[what], subtitle, table) : await toPdf(titles[what], subtitle, table);
  return new NextResponse(new Uint8Array(bytes), {
    headers: { "Content-Type": types[type], "Content-Disposition": `attachment; filename="${what}-${from}-${to}.${type}"`, "Cache-Control": "no-store" },
  });
}
