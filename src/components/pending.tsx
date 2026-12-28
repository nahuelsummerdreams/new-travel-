import Link from "next/link";
import { passengerStatus, type DocStatus, type DocType } from "@/lib/documents";
import { todayInArgentina } from "@/lib/format";
import { addDays } from "@/lib/calendar";
import { createClient } from "@/lib/supabase/server";

type Doc = { doc_type: DocType; status: DocStatus; expires_on: string | null; created_at: string };

/** Lo que el equipo tiene que resolver, calculado en el momento. */
export async function Pending({ isAdmin }: { isAdmin: boolean }) {
  const supabase = await createClient();
  const today = todayInArgentina();
  const [owing, soon, open, drafts, published] = await Promise.all([
    supabase.from("reservation_balances").select("reservation_id", { count: "exact", head: true }).gt("balance", 0).neq("status", "cancelled"),
    supabase.from("reservation_passengers")
      .select("passengers(passenger_documents(doc_type, status, expires_on, created_at)), reservations!inner(status, trips!inner(departure_date))")
      .neq("reservations.status", "cancelled").gte("reservations.trips.departure_date", today).lte("reservations.trips.departure_date", addDays(today, 30))
      .returns<{ passengers: { passenger_documents: Doc[] } }[]>(),
    supabase.from("trips").select("id").in("status", ["preparing", "confirmed"]).gte("departure_date", today),
    isAdmin ? supabase.from("packages").select("id", { count: "exact", head: true }).eq("status", "draft") : null,
    isAdmin ? supabase.from("packages").select("id", { count: "exact", head: true }).eq("published", true) : null,
  ]);
  if (owing.error || soon.error || open.error || drafts?.error || published?.error) throw new Error("No se pudieron calcular los pendientes.");
  const seats = open.data.length
    ? await supabase.from("trip_occupancy").select("available").in("trip_id", open.data.map((t) => t.id)) : null;
  if (seats?.error) throw new Error("No se pudieron leer los cupos.");
  const almostFull = seats?.data.filter((s) => s.available > 0 && s.available <= 5).length ?? 0;
  const missingDocs = soon.data.filter((r) => passengerStatus(r.passengers.passenger_documents, today) !== "complete").length;

  const items = [
    ["Reservas con saldo", owing.count ?? 0, "/panel/reservas?estado=con-saldo"],
    ["Sin documentación (salen en 30 días)", missingDocs, "/panel/documentacion"],
    ["Salidas casi completas", almostFull, "/panel/salidas"],
    ...(isAdmin ? [["Paquetes en borrador", drafts?.count ?? 0, "/panel/paquetes?estado=draft"], ["Publicados en la web", published?.count ?? 0, "/panel/web"]] as const : []),
  ] as const;

  return (
    <section aria-label="Para resolver">
      <h2 className="mb-2 font-semibold">Para resolver</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {items.map(([label, value, href]) => (
          <li key={label}><Link href={href} className="card block h-full transition hover:border-brand-500">
            <span className="block text-2xl font-semibold tabular-nums">{value}</span><span className="text-sm text-slate-500">{label}</span></Link></li>
        ))}
      </ul>
    </section>
  );
}
