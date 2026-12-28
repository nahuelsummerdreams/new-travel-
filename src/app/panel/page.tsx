import type { Metadata } from "next";
import Link from "next/link";
import { tripStatus, type TripStatus } from "@/lib/catalog";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatDateTime, formatMoney, todayInArgentina, type Currency } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inicio" };

type Stats = {
  passengers: number; active_trips: number; reservations: number; confirmed_passengers: number;
  money: { currency: Currency; sold: string; collected: string; pending: string }[] | null;
};
type Trip = { id: string; name: string; departure_date: string; capacity: number; status: string };
type Activity = { id: string; action: "insert" | "update" | "delete"; table_name: string; user_id: string | null; created_at: string };

const actionLabel = { insert: "Alta", update: "Cambio", delete: "Baja" };
const tableLabel: Record<string, string> = {
  profiles: "usuario", passengers: "pasajero", packages: "paquete", trips: "salida", trip_itinerary: "cronograma",
  reservations: "reserva", reservation_passengers: "pasajero en reserva", payments: "pago", rooms: "habitación",
  room_assignments: "asignación de habitación", passenger_documents: "documento",
};
export default async function Dashboard() {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const supabase = await createClient();

  const [stats, trips, activity, team] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase.from("trips").select("id, name, departure_date, capacity, status")
      .gte("departure_date", todayInArgentina()).neq("status", "cancelled").order("departure_date").limit(5),
    isAdmin ? supabase.from("users_activity").select("id, action, table_name, user_id, created_at")
      .order("created_at", { ascending: false }).limit(8) : null,
    isAdmin ? supabase.from("profiles").select("id, full_name") : null,
  ]);
  if (stats.error || trips.error || activity?.error || team?.error) throw new Error("No se pudo cargar el inicio.");

  const s = stats.data as Stats;
  const upcoming = (trips.data ?? []) as Trip[];
  const occupancy = upcoming.length
    ? await supabase.from("trip_occupancy").select("trip_id, occupied").in("trip_id", upcoming.map((t) => t.id))
    : null;
  if (occupancy?.error) throw new Error("No se pudieron leer los cupos.");
  const occupied = new Map(occupancy?.data?.map((o) => [o.trip_id, o.occupied]));
  const names = new Map(team?.data?.map((p) => [p.id, p.full_name]));

  const cards = [
    ["Pasajeros", s.passengers], ["Viajes activos", s.active_trips],
    ["Reservas", s.reservations], ["Pasajeros confirmados", s.confirmed_passengers],
  ] as const;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
        <h1 className="text-2xl font-semibold">Hola, {profile.full_name.split(" ")[0]}</h1>
        <p className="text-sm text-slate-500">{isAdmin ? "Así está la agencia hoy." : "Tu operación de hoy."}</p>
        </div>
        <div className="flex gap-2">
          <Link className="btn-ghost" href="/panel/pasajeros/nuevo">Nuevo pasajero</Link>
          <Link className="btn" href="/panel/reservas/nueva">Nueva reserva</Link>
        </div>
      </header>

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="card"><p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p></div>
        ))}
      </section>

      {s.money && (
        <section className="card" aria-label="Finanzas">
          <h2 className="font-semibold">Finanzas</h2>
          {s.money.length === 0 ? <p className="mt-2 text-sm text-slate-500">Todavía no hay ventas registradas.</p> :
            s.money.map((m) => (
              <dl key={m.currency} className="mt-3 grid gap-3 sm:grid-cols-3">
                {([["Vendido", m.sold], ["Cobrado", m.collected], ["Pendiente", m.pending]] as const).map(([k, v]) => (
                  <div key={k}><dt className="text-sm text-slate-500">{k} ({m.currency})</dt>
                    <dd className="text-xl font-semibold tabular-nums">{formatMoney(v, m.currency)}</dd></div>
                ))}
              </dl>
            ))}
        </section>
      )}

      <div className={`grid gap-6 ${isAdmin ? "lg:grid-cols-2" : ""}`}>
        <section className="card">
          <h2 className="font-semibold">Próximas salidas</h2>
          {upcoming.length === 0 ? <p className="mt-2 text-sm text-slate-500">No hay salidas programadas.</p> : (
            <ul className="mt-3 divide-y divide-slate-100">
              {upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div><Link className="font-medium text-brand-600 hover:underline" href={`/panel/salidas/${t.id}`}>{t.name}</Link>
                    <p className="text-slate-500">{formatDate(t.departure_date)} · {tripStatus[t.status as TripStatus]}</p></div>
                  <p className="tabular-nums">{occupied.get(t.id) ?? 0}/{t.capacity}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {isAdmin && (
          <section className="card">
            <h2 className="font-semibold">Actividad reciente</h2>
            {!activity?.data?.length ? <p className="mt-2 text-sm text-slate-500">Sin movimientos todavía.</p> : (
              <ul className="mt-3 divide-y divide-slate-100">
                {(activity.data as Activity[]).map((a) => (
                  <li key={a.id} className="flex justify-between gap-3 py-3 text-sm">
                    <span>{actionLabel[a.action]} de {tableLabel[a.table_name] ?? a.table_name}
                      <span className="block text-slate-500">{(a.user_id && names.get(a.user_id)) || "Sistema"}</span></span>
                    <time className="shrink-0 text-slate-500" dateTime={a.created_at}>{formatDateTime(a.created_at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
