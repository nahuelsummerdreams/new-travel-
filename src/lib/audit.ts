export const actionLabel = { insert: "Alta", update: "Cambio", delete: "Baja" } as const;
export const tableLabel: Record<string, string> = {
  profiles: "Usuario", passengers: "Pasajero", packages: "Paquete", trips: "Salida", trip_itinerary: "Cronograma",
  reservations: "Reserva", reservation_passengers: "Pasajero en reserva", payments: "Pago", rooms: "Habitación",
  room_assignments: "Asignación de habitación", passenger_documents: "Documento", passenger_list_versions: "Listado definitivo",
  cash_movements: "Movimiento de caja", installments: "Cuota", leads: "Interesado",
};

const fieldLabel: Record<string, string> = {
  first_name: "Nombre", last_name: "Apellido", dni: "DNI", phone: "Teléfono", email: "Correo", status: "Estado", published: "Publicado",
  total_price: "Precio acordado", price_per_passenger: "Precio por pasajero", reference_price: "Precio de referencia", capacity: "Capacidad",
  departure_date: "Salida", return_date: "Regreso", amount: "Importe", voided_at: "Anulado el", void_reason: "Motivo de anulación",
  role: "Rol", active: "Activo", name: "Nombre",
};
const hidden = new Set(["id", "organization_id", "created_at", "updated_at", "created_by", "uploaded_by", "voided_by", "search_text", "snapshot", "storage_path"]);
const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : typeof v === "boolean" ? (v ? "Sí" : "No") : typeof v === "object" ? JSON.stringify(v) : String(v));

/** Campos que cambiaron (o que tenía el registro dado de alta o de baja). */
export function changes(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  const keys = Object.keys({ ...before, ...after }).filter((k) => !hidden.has(k) && !k.endsWith("_id"));
  return keys
    .filter((k) => (before && after ? JSON.stringify(before[k]) !== JSON.stringify(after[k]) : show((after ?? before)![k]) !== "—"))
    .map((k) => ({ field: fieldLabel[k] ?? k, before: before ? show(before[k]) : null, after: after ? show(after[k]) : null }));
}
