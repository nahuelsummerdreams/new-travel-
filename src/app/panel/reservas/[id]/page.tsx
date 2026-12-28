import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Badge, Field, Select } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { PassengerPicker } from "@/components/passenger-picker";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatMoney, todayInArgentina, type Currency } from "@/lib/format";
import { paymentKind, paymentMethod, receiptCode, reservationStatus, type ReservationStatus } from "@/lib/reservations";
import { createClient } from "@/lib/supabase/server";
import { registerPayment, setPassengers, updateReservation, voidPayment } from "../actions";

export const metadata: Metadata = { title: "Reserva" };

type Reservation = {
  id: string; number: number; status: ReservationStatus; total_price: number; currency: Currency; notes: string | null; holder_passenger_id: string;
  trips: { id: string; name: string; departure_date: string };
  reservation_passengers: { passengers: { id: string; first_name: string; last_name: string; dni: string } }[];
};

export default async function ReservationPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ alta?: string }>;
}) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const [reservation, balance, payments, team] = await Promise.all([
    supabase.from("reservations")
      .select("id, number, status, total_price, currency, notes, holder_passenger_id, trips(id, name, departure_date), reservation_passengers(passengers(id, first_name, last_name, dni))")
      .eq("id", id.data).maybeSingle<Reservation>(),
    supabase.from("reservation_balances").select("paid, balance").eq("reservation_id", id.data).maybeSingle(),
    supabase.from("payments").select("id, amount, kind, method, paid_on, receipt_number, voided_at, void_reason, created_by")
      .eq("reservation_id", id.data).order("receipt_number"),
    isAdmin ? supabase.from("profiles").select("id, full_name") : null,
  ]);
  if (reservation.error || balance.error || payments.error || team?.error) throw new Error("No se pudo leer la reserva.");
  const r = reservation.data;
  if (!r || !balance.data) notFound();
  const names = new Map(team?.data?.map((u) => [u.id, u.full_name]));
  const cancelled = r.status === "cancelled";
  const owes = Number(balance.data.balance) > 0 && !cancelled;
  const created = (await searchParams).alta === "1";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/reservas">← Reservas</Link>
      <header>
        <h1 className="text-2xl font-semibold"><Link className="hover:underline" href={`/panel/salidas/${r.trips.id}`}>{r.trips.name}</Link></h1>
        <p className="text-sm text-slate-500">Reserva N.º {r.number} · Sale el {formatDate(r.trips.departure_date)}</p>
        <p className="mt-2"><Badge tone={cancelled ? "red" : r.status === "confirmed" ? "green" : "slate"}>{reservationStatus[r.status]}</Badge></p>
      </header>
      {created && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">Reserva creada. Registrá la seña más abajo.</p>}

      <dl className="grid gap-4 sm:grid-cols-3">
        {[["Precio acordado", r.total_price], ["Abonado", balance.data.paid], ["Saldo pendiente", cancelled ? 0 : balance.data.balance]].map(([k, v]) => (
          <div key={k} className="card"><dt className="text-sm text-slate-500">{k}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(v as number, r.currency)}</dd></div>
        ))}
      </dl>
      {cancelled && Number(balance.data.paid) > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Reserva cancelada con dinero cobrado. La devolución se resuelve fuera del sistema.</p>
      )}

      <section className="card">
        <h2 className="font-semibold">Pasajeros ({r.reservation_passengers.length})</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {[...r.reservation_passengers].sort((a, b) => Number(b.passengers.id === r.holder_passenger_id) - Number(a.passengers.id === r.holder_passenger_id)).map(({ passengers: p }) => (
            <li key={p.id} className="flex justify-between gap-3 py-2">
              <Link className="text-brand-600 hover:underline" href={`/panel/pasajeros/${p.id}`}>{p.last_name}, {p.first_name}</Link>
              <span className="text-slate-500">{p.id === r.holder_passenger_id ? "Titular · " : ""}{p.dni}</span>
            </li>
          ))}
        </ul>
        {r.notes && <p className="mt-3 text-sm text-slate-600">{r.notes}</p>}
      </section>

      {isAdmin && !cancelled && (
        <details className="card">
          <summary className="cursor-pointer font-semibold text-brand-600">Cambiar pasajeros</summary>
          <ActionForm action={setPassengers} className="mt-4 grid gap-4">
            <input type="hidden" name="id" value={r.id} />
            <PassengerPicker key={r.reservation_passengers.map((x) => x.passengers.id).join()} initial={r.reservation_passengers.map((x) => x.passengers)} initialHolder={r.holder_passenger_id} />
            <Field unique name="total_price" label="Nuevo precio total (vacío: se ajusta solo por la diferencia de pasajeros)" inputMode="decimal" />
            <p className="text-sm text-slate-500">Los pagos se conservan. Quien salga de la reserva libera su habitación.</p>
            <div><SubmitButton>Guardar pasajeros</SubmitButton></div>
          </ActionForm>
        </details>
      )}

      <section className="card">
        <h2 className="font-semibold">Pagos</h2>
        {payments.data.length === 0 ? <p className="mt-2 text-sm text-slate-500">Todavía no hay pagos.</p> : (
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {payments.data.map((p) => (
              <li key={p.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={p.voided_at ? "text-slate-400 line-through" : ""}>
                    <strong className="tabular-nums">{formatMoney(p.amount, r.currency)}</strong> · {paymentKind[p.kind as keyof typeof paymentKind]} · {paymentMethod[p.method as keyof typeof paymentMethod]} · {formatDate(p.paid_on)}
                  </span>
                  <Link className="text-brand-600 underline" href={`/panel/reservas/${r.id}/recibo/${p.id}`}>Comprobante {receiptCode(p.receipt_number)}</Link>
                </div>
                {isAdmin && <p className="text-xs text-slate-500">Registró: {names.get(p.created_by) ?? "—"}</p>}
                {p.voided_at && <p className="text-xs text-red-700">Anulado: {p.void_reason}</p>}
                {isAdmin && !p.voided_at && (
                  <details>
                    <summary className="cursor-pointer text-xs text-red-700">Anular pago</summary>
                    <ActionForm action={voidPayment} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="payment" value={p.id} />
                      <input className="input !w-auto flex-1" name="reason" placeholder="Motivo" aria-label="Motivo de anulación" required />
                      <SubmitButton className="btn-ghost !text-red-700">Confirmar anulación</SubmitButton>
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {owes && (
        <ActionForm action={registerPayment} className="card grid gap-4 sm:grid-cols-2">
          <h2 className="col-span-full font-semibold">Registrar pago</h2>
          <input type="hidden" name="id" value={r.id} />
          <Field name="amount" label="Importe" inputMode="decimal" required />
          <Select name="kind" label="Concepto" value={payments.data.some((p) => !p.voided_at) ? "installment" : "deposit"} options={paymentKind} />
          <Select name="method" label="Medio de pago" value="" options={{ "": "Elegí", ...paymentMethod }} />
          <Field name="paid_on" label="Fecha del pago" type="date" value={todayInArgentina()} max={todayInArgentina()} />
          <Field name="notes" label="Observaciones" wide />
          <div className="col-span-full"><SubmitButton>Registrar pago</SubmitButton></div>
        </ActionForm>
      )}

      {isAdmin && !cancelled && (
        <ActionForm action={updateReservation} className="card grid gap-4 sm:grid-cols-2">
          <h2 className="col-span-full font-semibold">Administrar reserva</h2>
          <input type="hidden" name="id" value={r.id} />
          <Select name="status" label="Estado" value={r.status} options={reservationStatus} />
          <Field name="total_price" label="Precio acordado" inputMode="decimal" value={String(r.total_price).replace(".", ",")} required />
          <label className="col-span-full flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" name="confirm" /> Confirmo la cancelación (solo si elegís “Cancelada”)</label>
          <div className="col-span-full"><SubmitButton className="btn-ghost">Guardar</SubmitButton></div>
        </ActionForm>
      )}
    </div>
  );
}
