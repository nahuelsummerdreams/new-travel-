import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/fields";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { searchTerms } from "@/lib/passengers";
import { parseReservationCode, reservationCode, reservationStatus, type ReservationStatus } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reservas" };
const PAGE = 25;

type Row = {
  id: string; number: number; status: ReservationStatus; reserved_at: string;
  trips: { name: string; departure_date: string };
  holder: { first_name: string; last_name: string };
  reservation_passengers: { count: number }[];
};

export default async function Reservations({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string; pagina?: string }> }) {
  await requireProfile();
  const { q = "", estado = "", pagina = "1" } = await searchParams;
  const page = Math.max(1, Number.parseInt(pagina, 10) || 1);
  const supabase = await createClient();

  let ids: string[] | null = null;
  const number = parseReservationCode(q);
  const terms = number !== null ? [] : searchTerms(q);
  if (terms.length) {
    let people = supabase.from("passengers").select("id").limit(100);
    for (const term of terms) people = people.ilike("search_text", `%${term}%`);
    const found = await people;
    if (found.error) throw new Error("No se pudo buscar.");
    const links = found.data.length
      ? await supabase.from("reservation_passengers").select("reservation_id").in("passenger_id", found.data.map((p) => p.id)).limit(200) : null;
    ids = links?.data?.map((l) => l.reservation_id) ?? [];
  }
  if (estado === "con-saldo") {
    let owing = supabase.from("reservation_balances").select("reservation_id").gt("balance", 0).neq("status", "cancelled").limit(200);
    if (ids) owing = owing.in("reservation_id", ids);
    const result = await owing;
    if (result.error) throw new Error("No se pudieron leer los saldos.");
    ids = result.data.map((r) => r.reservation_id);
  }

  let query = supabase.from("reservations")
    .select("id, number, status, reserved_at, trips(name, departure_date), reservation_passengers(count), holder:passengers!reservations_organization_id_holder_passenger_id_fkey(first_name, last_name)", { count: "exact" })
    .order("number", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (number !== null) query = query.eq("number", number);
  if (ids) query = query.in("id", ids);
  if (estado in reservationStatus) query = query.eq("status", estado);
  const { data: found, count, error } = await query.returns<Row[]>();
  if (error && error.code !== "PGRST103") throw new Error("No se pudieron leer las reservas.");
  const data = found ?? [];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (p: number) => `?${new URLSearchParams({ q, estado, pagina: String(p) })}`;
  const balances = data.length
    ? await supabase.from("reservation_balances").select("reservation_id, currency, balance, total_price").in("reservation_id", data.map((r) => r.id)) : null;
  if (balances?.error) throw new Error("No se pudieron leer los saldos.");
  const money = new Map(balances?.data?.map((b) => [b.reservation_id, b]));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Reservas</h1>
        <Link className="btn" href="/panel/reservas/nueva">Nueva reserva</Link>
      </header>
      <form className="flex flex-wrap gap-2" role="search">
        <input className="input !w-auto min-w-0 flex-1" name="q" defaultValue={q} placeholder="Código (NT-00012), pasajero o DNI" aria-label="Buscar reservas" />
        <select className="input !w-auto" name="estado" defaultValue={estado} aria-label="Estado">
          <option value="">Todas</option><option value="con-saldo">Con saldo pendiente</option>
          {Object.entries(reservationStatus).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn-ghost">Buscar</button>
      </form>
      {data.length === 0 ? <p className="card text-sm text-slate-600">No hay reservas para mostrar.</p> : (
        <ul className="card divide-y divide-slate-100 !py-1">
          {data.map((r) => {
            const m = money.get(r.id);
            return (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <Link className="font-medium text-brand-600 hover:underline" href={`/panel/reservas/${r.id}`}>{r.holder.last_name}, {r.holder.first_name}</Link>
                  <p className="text-slate-500"><strong className="text-slate-700">{reservationCode(r.number)}</strong> · {r.reservation_passengers[0]?.count ?? 0} pas. · {r.trips.name} · {formatDate(r.trips.departure_date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  {m && r.status !== "cancelled" && (Number(m.balance) === 0
                    ? <Badge tone="green">Pagada</Badge>
                    : <span className="tabular-nums">Debe {formatMoney(m.balance, m.currency as Currency)}</span>)}
                  <Badge tone={r.status === "cancelled" ? "red" : r.status === "confirmed" ? "green" : "slate"}>{reservationStatus[r.status]}</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {(pages > 1 || page > 1) && (
        <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link className="btn-ghost" href={href(page - 1)}>Más nuevas</Link> : <span />}
          <span className="text-slate-500">Página {page} de {pages}</span>
          {page < pages ? <Link className="btn-ghost" href={href(page + 1)}>Anteriores</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
