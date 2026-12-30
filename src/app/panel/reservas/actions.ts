"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { parseAmount } from "@/lib/catalog";
import { dbMessage } from "@/lib/db-errors";
import { identitySchema, searchTerms } from "@/lib/passengers";
import { createClient } from "@/lib/supabase/server";

export type Found = { id: string; first_name: string; last_name: string; dni: string };

export async function searchPassengers(q: string): Promise<Found[]> {
  await requireProfile();
  const terms = searchTerms(String(q));
  if (!terms.length) return [];
  const supabase = await createClient();
  let query = supabase.from("passengers").select("id, first_name, last_name, dni").is("archived_at", null).order("last_name").limit(8);
  for (const term of terms) query = query.ilike("search_text", `%${term}%`);
  const { data, error } = await query;
  if (error) throw new Error("No se pudo buscar.");
  return data;
}

function amountOrNull(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text ? parseAmount(text) : null;
}

export async function createReservation(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = z.object({
    trip: z.guid("Elegí una salida."),
    passengers: z.array(z.guid()),
    holder: z.union([z.literal(""), z.guid()]),
    notes: z.string().max(1000),
  }).safeParse({ trip: data.get("trip"), passengers: data.getAll("passenger"), holder: data.get("holder") ?? "", notes: data.get("notes") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Filas de pasajeros nuevos: las totalmente vacías se descartan; las incompletas avisan.
  const column = (name: string) => data.getAll(name).map((v) => String(v).trim());
  const [firsts, lasts, dnis, births] = ["new_first", "new_last", "new_dni", "new_birth"].map(column);
  const added = firsts.map((first_name, i) => ({ first_name, last_name: lasts[i], dni: dnis[i], birth_date: births[i] }))
    .filter((p) => p.first_name || p.last_name || p.dni || p.birth_date);
  const people: { first_name: string; last_name: string; dni: string; birth_date: string }[] = [];
  for (const [i, person] of added.entries()) {
    const ok = identitySchema.extend({ birth_date: z.iso.date("Falta la fecha de nacimiento.") }).safeParse(person);
    if (!ok.success) return { error: `Pasajero nuevo ${i + 1}: ${ok.error.issues[0].message}` };
    if (ok.data.birth_date > new Date().toISOString().slice(0, 10)) return { error: `Pasajero nuevo ${i + 1}: revisá la fecha de nacimiento.` };
    if (people.some((p) => p.dni === ok.data.dni)) return { error: `El DNI ${ok.data.dni} está repetido en la reserva.` };
    people.push(ok.data);
  }
  if (parsed.data.passengers.length + people.length === 0) return { error: "Agregá al menos un pasajero." };
  if (parsed.data.passengers.length && !parsed.data.holder) return { error: "Indicá quién es el titular." };
  const raw = String(data.get("total_price") ?? "").trim();
  const total = amountOrNull(raw);
  if (raw && total === null) return { error: "Precio acordado inválido." };

  // La seña se valida antes de crear nada, para no dejar una reserva a medias por un importe mal escrito.
  const rawDeposit = String(data.get("deposit") ?? "").trim();
  const deposit = amountOrNull(rawDeposit);
  const method = z.enum(["cash", "transfer", "card", "other"]).safeParse(data.get("method") ?? "cash");
  if (rawDeposit && (deposit === null || Number(deposit) <= 0 || !method.success)) return { error: "Revisá el importe de la seña." };
  // Tarifa elegida (si la salida tiene varias). La base de datos verifica que sea una de la lista.
  const fare = Number(data.get("fare") ?? 0);
  const supabase = await createClient();
  const common = { p_trip_id: parsed.data.trip, p_total_price: total ?? (fare > 0 ? fare * (people.length + parsed.data.passengers.length) : null), p_notes: parsed.data.notes.trim() || null };
  const { data: id, error } = people.length
    ? await supabase.rpc("book_with_new_passengers", { ...common, p_new: people, p_existing: parsed.data.passengers, p_holder: parsed.data.holder || null })
    : await supabase.rpc("create_reservation", { ...common, p_passenger_ids: parsed.data.passengers, p_holder_id: parsed.data.holder });
  if (error) return { error: dbMessage(error, "No se pudo crear la reserva.") };
  revalidatePath("/panel", "layout");
  if (deposit && method.success) {
    const paid = await supabase.rpc("register_payment", { p_reservation_id: id, p_amount: deposit, p_method: method.data, p_kind: "deposit", p_paid_on: null, p_notes: null });
    // La reserva ya existe: si la seña falla se avisa en su pantalla, no se vuelve a crear.
    if (paid.error) redirect(`/panel/reservas/${id}?alta=1&sena=error`);
    redirect(`/panel/reservas/${id}/recibo/${paid.data}?alta=1`);
  }
  redirect(`/panel/reservas/${id}?alta=1`);
}

export async function registerPayment(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = z.object({
    id: z.guid(), method: z.enum(["cash", "transfer", "card", "other"], "Elegí el medio de pago."),
    kind: z.enum(["deposit", "installment"]), paid_on: z.union([z.literal(""), z.iso.date("Fecha inválida.")]), notes: z.string().max(500),
  }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const amount = amountOrNull(data.get("amount"));
  if (!amount || Number(amount) <= 0) return { error: "Ingresá un importe válido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("register_payment", {
    p_reservation_id: parsed.data.id, p_amount: amount, p_method: parsed.data.method, p_kind: parsed.data.kind,
    p_paid_on: parsed.data.paid_on || null, p_notes: parsed.data.notes.trim() || null,
  });
  if (error) return { error: dbMessage(error, "No se pudo registrar el pago. Revisá la lista antes de reintentar.") };
  revalidatePath("/panel", "layout");
  return { ok: "Pago registrado." };
}

export async function voidPayment(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.guid().safeParse(data.get("payment"));
  if (!id.success) return { error: "Pago inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_payment", { p_payment_id: id.data, p_reason: String(data.get("reason") ?? "") });
  if (error) return { error: dbMessage(error, "No se pudo anular.") };
  revalidatePath("/panel", "layout");
  return { ok: "Pago anulado." };
}

export async function updateReservation(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ id: z.guid(), status: z.enum(["pending", "reserved", "confirmed", "cancelled", "finished"]) })
    .safeParse({ id: data.get("id"), status: data.get("status") });
  if (!parsed.success) return { error: "Datos inválidos." };
  const total = amountOrNull(data.get("total_price"));
  if (total === null) return { error: "Precio acordado inválido." };
  if (parsed.data.status === "cancelled" && data.get("confirm") !== "on") {
    return { error: "Para cancelar, marcá la confirmación: la reserva no se puede reactivar." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_reservation", { p_reservation_id: parsed.data.id, p_status: parsed.data.status, p_total_price: total });
  if (error) return { error: dbMessage(error, "No se pudo guardar.") };
  revalidatePath("/panel", "layout");
  return { ok: "Reserva actualizada." };
}

export async function setPassengers(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({
    id: z.guid(), passengers: z.array(z.guid()).min(1, "Dejá al menos un pasajero."), holder: z.guid("Indicá quién es el titular."),
  }).safeParse({ id: data.get("id"), passengers: data.getAll("passenger"), holder: data.get("holder") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const raw = String(data.get("total_price") ?? "").trim();
  const total = amountOrNull(raw);
  if (raw && total === null) return { error: "Precio inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_reservation_passengers", {
    p_reservation_id: parsed.data.id, p_passenger_ids: parsed.data.passengers, p_holder_id: parsed.data.holder, p_total_price: total,
  });
  if (error) return { error: dbMessage(error, "No se pudieron cambiar los pasajeros.") };
  revalidatePath("/panel", "layout");
  return { ok: "Pasajeros actualizados." };
}

export async function setPaymentPlan(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = z.object({
    id: z.guid(), count: z.coerce.number().int().min(1, "Elegí las cuotas.").max(24, "Hasta 24 cuotas."), first: z.iso.date("Falta el primer vencimiento."),
  }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_payment_plan", { p_reservation_id: parsed.data.id, p_count: parsed.data.count, p_first_due: parsed.data.first });
  if (error) return { error: dbMessage(error, "No se pudo armar el plan.") };
  revalidatePath("/panel", "layout");
  return { ok: "Plan de cuotas guardado." };
}
