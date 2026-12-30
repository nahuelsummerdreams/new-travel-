import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Documents, type Document } from "@/components/documents";
import { ActionForm, SubmitButton } from "@/components/form";
import { PassengerFields, type Passenger } from "@/components/passenger-fields";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatDateTime, formatMoney, type Currency } from "@/lib/format";
import { receiptCode, reservationStatus, type ReservationStatus } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";
import { setArchived, updatePassenger } from "../actions";

export const metadata: Metadata = { title: "Ficha del pasajero" };

type Booking = {
  reservation_id: string;
  reservations: { status: string; trips: { name: string; departure_date: string } };
};

export default async function PassengerPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ alta?: string; interes?: string }>;
}) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createClient();
  const [passenger, bookings, activity, documents] = await Promise.all([
    supabase.from("passengers").select("*").eq("id", id.data).maybeSingle<Passenger>(),
    supabase.from("reservation_passengers")
      .select("reservation_id, reservations(status, trips(name, departure_date))").eq("passenger_id", id.data),
    isAdmin ? supabase.from("users_activity").select("id, action, created_at, user_id")
      .eq("table_name", "passengers").eq("record_id", id.data).order("created_at", { ascending: false }).limit(10) : null,
    supabase.from("passenger_documents").select("id, doc_type, status, expires_on, notes, storage_path, created_at")
      .eq("passenger_id", id.data).order("created_at", { ascending: false }).returns<Document[]>(),
  ]);
  if (passenger.error || bookings.error || activity?.error || documents.error) throw new Error("No se pudo leer la ficha.");
  const p = passenger.data;
  if (!p) notFound();

  const list = (bookings.data ?? []) as unknown as Booking[];
  const balances = list.length
    ? await supabase.from("reservation_balances").select("reservation_id, currency, total_price, paid, balance")
        .in("reservation_id", list.map((b) => b.reservation_id))
    : null;
  if (balances?.error) throw new Error("No se pudieron leer los saldos.");
  const money = new Map(balances?.data?.map((b) => [b.reservation_id, b]));
  const history = list.length
    ? await supabase.from("payments").select("id, amount, currency, paid_on, receipt_number, voided_at, reservation_id")
        .in("reservation_id", list.map((b) => b.reservation_id)).order("paid_on", { ascending: false })
    : null;
  if (history?.error) throw new Error("No se pudo leer el historial de pagos.");
  const team = activity ? await supabase.from("profiles").select("id, full_name") : null;
  const names = new Map(team?.data?.map((u) => [u.id, u.full_name]));
  const { alta, interes } = await searchParams;
  const created = alta === "1";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/pasajeros">← Pasajeros</Link>
      <header>
        <h1 className="text-2xl font-semibold">{p.last_name}, {p.first_name}</h1>
        <p className="text-sm text-slate-500">DNI {p.dni}{p.archived_at ? " · Archivado" : ""}</p>
      </header>
      {interes === "1" && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">El paquete quedó anotado en <Link className="font-semibold underline" href="/panel/interesados">Interesados</Link>. Cuando haya fecha, hacé la reserva.</p>}
      {created && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          <p>Pasajero registrado.</p>
          <Link className="btn !py-1.5" href={`/panel/reservas/nueva?pasajero=${p.id}`}>Siguiente: hacer su reserva</Link>
        </div>
      )}

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Viajes y saldos</h2>
          {!p.archived_at && <Link className="btn-ghost" href={`/panel/reservas/nueva?pasajero=${p.id}`}>Nueva reserva</Link>}
        </div>
        {list.length === 0 ? <p className="mt-2 text-sm text-slate-500">Sin reservas todavía.</p> : (
          <ul className="mt-2 divide-y divide-slate-100">
            {list.map((b) => {
              const m = money.get(b.reservation_id);
              return (
                <li key={b.reservation_id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <span><Link className="font-medium text-brand-600 hover:underline" href={`/panel/reservas/${b.reservation_id}`}>{b.reservations.trips.name}</Link>
                    <span className="block text-slate-500">{formatDate(b.reservations.trips.departure_date)} · {reservationStatus[b.reservations.status as ReservationStatus]}</span></span>
                  {m && <span className="text-right tabular-nums">Saldo de la reserva: {formatMoney(m.balance, m.currency as Currency)}
                    <span className="block text-slate-500">Pagado {formatMoney(m.paid, m.currency as Currency)} de {formatMoney(m.total_price, m.currency as Currency)}</span></span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {!!history?.data.length && (
        <section className="card" aria-label="Historial de pagos">
          <h2 className="font-semibold">Pagos de sus reservas</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {history.data.map((h) => (
              <li key={h.id} className="flex justify-between gap-3 py-2">
                <Link className="text-brand-600 hover:underline" href={`/panel/reservas/${h.reservation_id}/recibo/${h.id}`}>{formatDate(h.paid_on)} · Comprobante {receiptCode(h.receipt_number)}</Link>
                <span className={h.voided_at ? "text-slate-400 line-through" : "tabular-nums"}>{formatMoney(h.amount, h.currency as Currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Documents passengerId={p.id} items={documents.data} isAdmin={isAdmin} />

      <ActionForm action={updatePassenger} className="card grid gap-6">
        <input type="hidden" name="id" value={p.id} />
        {!isAdmin && <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">Nombre, apellido y DNI solo puede corregirlos un socio.</p>}
        <PassengerFields value={p} lockIdentity={!isAdmin} />
        <div className="col-span-full"><SubmitButton>Guardar cambios</SubmitButton></div>
      </ActionForm>

      {isAdmin && (
        <>
          <section className="card">
            <h2 className="font-semibold">Historial</h2>
            <ul className="mt-2 divide-y divide-slate-100 text-sm">
              {activity?.data?.map((a) => (
                <li key={a.id} className="flex justify-between gap-3 py-2">
                  <span>{a.action === "insert" ? "Alta" : "Cambio"} · {(a.user_id && names.get(a.user_id)) || "Sistema"}</span>
                  <time className="text-slate-500" dateTime={a.created_at}>{formatDateTime(a.created_at)}</time>
                </li>
              ))}
            </ul>
          </section>
          <ActionForm action={setArchived} className="flex flex-wrap items-center gap-3">
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="archive" value={p.archived_at ? "0" : "1"} />
            <SubmitButton className="btn-ghost">{p.archived_at ? "Restaurar pasajero" : "Archivar pasajero"}</SubmitButton>
            {!p.archived_at && <span className="text-sm text-slate-500">Deja de ofrecerse para reservas; no se borra su historial.</span>}
          </ActionForm>
        </>
      )}
    </div>
  );
}
