import { documentStatus, passengerStatus, type DocStatus, type DocType } from "@/lib/documents";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { reservationStatus, type ReservationStatus } from "@/lib/reservations";

export type ListRow = {
  last_name: string; first_name: string; dni: string; birth_date: string | null; phone: string | null; hotel: string | null;
  room: string | null; status: ReservationStatus; docs: DocStatus;
  /** Solo en datos en vivo, y solo en la fila del titular, para no sumar dos veces la misma reserva. */
  money?: { total: string; paid: string; balance: string; currency: Currency } | null;
};

export const formats = {
  general: "Listado general", pasajeros: "Lista de pasajeros", habitaciones: "Por habitación", transporte: "Para transporte",
  documentacion: "Documentación", financiero: "Con información financiera",
} as const;
export type Format = keyof typeof formats;
export const adminOnlyFormats: Format[] = ["financiero"];

type Column = { header: string; width: number; value: (r: ListRow, index: number) => string };
const date = (v: string | null) => (v ? formatDate(v) : "");
const shortDate = (v: string | null) => (v ? v.split("-").reverse().join("/") : "");
const money = (r: ListRow, key: "total" | "paid" | "balance") => (r.money ? formatMoney(r.money[key], r.money.currency) : "");

const col = {
  n: { header: "N.º", width: 5, value: (_: ListRow, i: number) => String(i + 1) },
  last: { header: "Apellido", width: 18, value: (r: ListRow) => r.last_name },
  first: { header: "Nombre", width: 18, value: (r: ListRow) => r.first_name },
  dni: { header: "DNI", width: 12, value: (r: ListRow) => r.dni },
  birth: { header: "Nacimiento", width: 13, value: (r: ListRow) => date(r.birth_date) },
  phone: { header: "Teléfono", width: 15, value: (r: ListRow) => r.phone ?? "" },
  hotel: { header: "Hotel", width: 18, value: (r: ListRow) => r.hotel ?? "" },
  room: { header: "Habitación", width: 11, value: (r: ListRow) => r.room ?? "Sin asignar" },
  status: { header: "Reserva", width: 12, value: (r: ListRow) => reservationStatus[r.status] },
  docs: { header: "Documentación", width: 15, value: (r: ListRow) => documentStatus[r.docs] },
  total: { header: "Total reserva", width: 16, value: (r: ListRow) => money(r, "total") },
  paid: { header: "Pagado", width: 16, value: (r: ListRow) => money(r, "paid") },
  balance: { header: "Saldo", width: 16, value: (r: ListRow) => money(r, "balance") },
} satisfies Record<string, Column>;

/** Los listados para proveedores (habitaciones, transporte) llevan solo lo necesario: sin teléfonos ni dinero. */
export const columns: Record<Format, Column[]> = {
  general: [col.n, col.last, col.first, col.dni, col.birth, col.phone, col.hotel, col.room, col.status, col.docs],
  pasajeros: [col.n, col.last, col.first, col.dni, { header: "Fecha de nacimiento", width: 20, value: (r: ListRow) => shortDate(r.birth_date) }, { header: "¿Subió? (Sí / No)", width: 18, value: () => "" }],
  habitaciones: [col.room, col.last, col.first, col.dni, col.birth],
  transporte: [col.n, col.last, col.first, col.dni, col.birth],
  documentacion: [col.n, col.last, col.first, col.dni, col.phone, col.docs],
  financiero: [col.n, col.last, col.first, col.dni, col.status, col.total, col.paid, col.balance],
};

export function sortRows(rows: ListRow[], format: Format) {
  const byName = (a: ListRow, b: ListRow) => a.last_name.localeCompare(b.last_name, "es") || a.first_name.localeCompare(b.first_name, "es") || a.dni.localeCompare(b.dni);
  return [...rows].sort((a, b) => format === "habitaciones"
    ? Number(a.room === null) - Number(b.room === null) || (a.room ?? "").localeCompare(b.room ?? "", "es", { numeric: true }) || byName(a, b)
    : byName(a, b));
}

export const table = (rows: ListRow[], format: Format) => ({
  headers: columns[format].map((c) => c.header),
  widths: columns[format].map((c) => c.width),
  body: sortRows(rows, format).map((r, i) => columns[format].map((c) => c.value(r, i))),
});

/** Comparable entre una versión guardada y los datos actuales (sin dinero). */
export const fingerprint = (rows: ListRow[]) => JSON.stringify(sortRows(rows, "general").map((r) =>
  [r.last_name, r.first_name, r.dni, r.birth_date, r.phone, r.hotel, r.room, r.status, r.docs]));

type Source = {
  passengers: {
    id: string; last_name: string; first_name: string; dni: string; birth_date: string | null; phone: string | null;
    passenger_documents: { doc_type: DocType; status: DocStatus; expires_on: string | null; created_at: string }[];
  };
  reservations: { id: string; status: ReservationStatus; holder_passenger_id: string };
};

export function buildRows(
  source: Source[], hotel: string | null, rooms: Map<string, string>, today: string,
  balances?: Map<string, { total_price: string; paid: string; balance: string; currency: Currency }>,
): ListRow[] {
  return source.map(({ passengers: p, reservations: r }) => {
    const b = balances?.get(r.id);
    return {
      last_name: p.last_name, first_name: p.first_name, dni: p.dni, birth_date: p.birth_date, phone: p.phone, hotel,
      room: rooms.get(p.id) ?? null, status: r.status, docs: passengerStatus(p.passenger_documents, today),
      money: b && r.holder_passenger_id === p.id ? { total: String(b.total_price), paid: String(b.paid), balance: String(b.balance), currency: b.currency } : null,
    };
  });
}
export type { Source };
