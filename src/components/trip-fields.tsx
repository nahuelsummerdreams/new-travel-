import { Area, Check, Field, Select } from "@/components/fields";
import { tripStatus, type TripStatus } from "@/lib/catalog";

export type Trip = {
  id: string; package_id: string; name: string; departure_date: string; return_date: string; departure_time: string | null;
  return_time: string | null; meeting_point: string | null; transport: string | null; hotel: string | null; capacity: number;
  price_per_passenger: number; currency: "ARS" | "USD"; status: TripStatus; published: boolean; coordinator: string | null; notes: string | null;
};

export function TripFields({ value: t, packages }: { value: Partial<Trip>; packages: Record<string, string> }) {
  return (
    <>
      <Select name="package_id" label="Paquete" value={t.package_id ?? ""} options={packages} />
      <Field name="name" label="Nombre de la salida" value={t.name} required />
      <Field name="departure_date" label="Fecha de salida" value={t.departure_date} type="date" required />
      <Field name="return_date" label="Fecha de regreso" value={t.return_date} type="date" required />
      <Field name="departure_time" label="Horario de salida" value={t.departure_time?.slice(0, 5)} type="time" />
      <Field name="return_time" label="Horario de regreso" value={t.return_time?.slice(0, 5)} type="time" />
      <Field name="meeting_point" label="Punto de encuentro" value={t.meeting_point} wide />
      <Field name="transport" label="Transporte" value={t.transport} />
      <Field name="hotel" label="Hotel" value={t.hotel} />
      <Field name="capacity" label="Capacidad total" value={t.capacity} type="number" min={1} required />
      <Field name="price_per_passenger" label="Precio por pasajero" inputMode="decimal" required
        value={t.price_per_passenger == null ? "" : String(t.price_per_passenger).replace(".", ",")} />
      <Select name="currency" label="Moneda" value={t.currency ?? "ARS"} options={{ ARS: "Pesos (ARS)", USD: "Dólares (USD)" }} />
      <Select name="status" label="Estado" value={t.status ?? "preparing"} options={tripStatus} />
      <Field name="coordinator" label="Coordinador" value={t.coordinator} />
      <div className="flex items-end pb-2"><Check name="published" label="Publicar en la web" checked={t.published} /></div>
      <Area name="notes" label="Observaciones internas" value={t.notes} rows={2} />
    </>
  );
}
