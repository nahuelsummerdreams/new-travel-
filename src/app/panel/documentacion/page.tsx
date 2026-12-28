import type { Metadata } from "next";
import Link from "next/link";
import { statusTone } from "@/components/documents";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { documentStatus, passengerStatus, type DocStatus, type DocType } from "@/lib/documents";
import { formatDate, todayInArgentina } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Documentación" };

type Row = {
  passengers: {
    id: string; first_name: string; last_name: string; dni: string;
    passenger_documents: { doc_type: DocType; status: DocStatus; expires_on: string | null; created_at: string }[];
  };
};

export default async function Documentation({ searchParams }: { searchParams: Promise<{ salida?: string; ver?: string }> }) {
  await requireProfile();
  const { salida, ver = "pendientes" } = await searchParams;
  const today = todayInArgentina();
  const supabase = await createClient();
  const trips = await supabase.from("trips").select("id, name, departure_date, return_date")
    .gte("return_date", today).neq("status", "cancelled").order("departure_date").limit(200);
  if (trips.error) throw new Error("No se pudieron leer las salidas.");
  const trip = trips.data.find((t) => t.id === salida) ?? trips.data[0];
  const people = trip
    ? await supabase.from("reservation_passengers")
        .select("passengers(id, first_name, last_name, dni, passenger_documents(doc_type, status, expires_on, created_at)), reservations!inner(trip_id, status)")
        .eq("reservations.trip_id", trip.id).neq("reservations.status", "cancelled").returns<Row[]>()
    : null;
  if (people?.error) throw new Error("No se pudo leer la documentación.");
  const rows = (people?.data ?? []).map(({ passengers: p }) => {
    // Vence durante el viaje: se avisa aunque hoy esté vigente.
    const expiring = p.passenger_documents.some((d) => d.expires_on && d.expires_on >= today && d.expires_on <= trip!.return_date);
    return { ...p, status: passengerStatus(p.passenger_documents, today), expiring };
  }).sort((a, b) => a.last_name.localeCompare(b.last_name, "es"));
  const incomplete = rows.filter((r) => r.status !== "complete" || r.expiring);
  const shown = ver === "todos" ? rows : incomplete;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-2xl font-semibold">Documentación</h1>
      {!trip ? <p className="card text-sm text-slate-600">No hay salidas próximas.</p> : (
        <>
          <form className="flex flex-wrap gap-2">
            <select className="input !w-auto min-w-0 flex-1" name="salida" defaultValue={trip.id} aria-label="Salida">
              {trips.data.map((t) => <option key={t.id} value={t.id}>{formatDate(t.departure_date)} · {t.name}</option>)}
            </select>
            <select className="input !w-auto" name="ver" defaultValue={ver} aria-label="Mostrar">
              <option value="pendientes">Solo con pendientes</option><option value="todos">Todos</option>
            </select>
            <button className="btn-ghost">Ver</button>
          </form>
          <p className="text-sm text-slate-600">{rows.length === 0 ? "Esta salida todavía no tiene pasajeros."
            : `${rows.length - incomplete.length} de ${rows.length} pasajeros con la documentación en regla.`}</p>
          {shown.length > 0 && (
            <ul className="card divide-y divide-slate-100 !py-1 text-sm">
              {shown.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <Link className="font-medium text-brand-600 hover:underline" href={`/panel/pasajeros/${r.id}`}>{r.last_name}, {r.first_name}</Link>
                  <span className="flex items-center gap-2">
                    {r.expiring && <Badge tone="orange">Vence antes del regreso</Badge>}
                    <Badge tone={statusTone[r.status]}>{documentStatus[r.status]}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
