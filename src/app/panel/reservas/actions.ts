"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { parseAmount } from "@/lib/catalog";
import { dbMessage } from "@/lib/db-errors";
import { searchTerms } from "@/lib/passengers";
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
    trip: z.uuid("Elegí una salida."),
    passengers: z.array(z.uuid()).min(1, "Agregá al menos un pasajero."),
    holder: z.uuid("Indicá quién es el titular."),
    notes: z.string().max(1000),
  }).safeParse({ trip: data.get("trip"), passengers: data.getAll("passenger"), holder: data.get("holder"), notes: data.get("notes") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const raw = String(data.get("total_price") ?? "").trim();
  const total = amountOrNull(raw);
  if (raw && total === null) return { error: "Precio acordado inválido." };

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_reservation", {
    p_trip_id: parsed.data.trip, p_passenger_ids: parsed.data.passengers, p_holder_id: parsed.data.holder,
    p_total_price: total, p_notes: parsed.data.notes.trim() || null,
  });
  if (error) return { error: dbMessage(error, "No se pudo crear la reserva.") };
  revalidatePath("/panel", "layout");
  redirect(`/panel/reservas/${id}?alta=1`);
}

export async function registerPayment(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = z.object({
    id: z.uuid(), method: z.enum(["cash", "transfer", "card", "other"], "Elegí el medio de pago."),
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
  const id = z.uuid().safeParse(data.get("payment"));
  if (!id.success) return { error: "Pago inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_payment", { p_payment_id: id.data, p_reason: String(data.get("reason") ?? "") });
  if (error) return { error: dbMessage(error, "No se pudo anular.") };
  revalidatePath("/panel", "layout");
  return { ok: "Pago anulado." };
}

export async function updateReservation(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ id: z.uuid(), status: z.enum(["pending", "reserved", "confirmed", "cancelled", "finished"]) })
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
    id: z.uuid(), passengers: z.array(z.uuid()).min(1, "Dejá al menos un pasajero."), holder: z.uuid("Indicá quién es el titular."),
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
    id: z.uuid(), count: z.coerce.number().int().min(1, "Elegí las cuotas.").max(24, "Hasta 24 cuotas."), first: z.iso.date("Falta el primer vencimiento."),
  }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_payment_plan", { p_reservation_id: parsed.data.id, p_count: parsed.data.count, p_first_due: parsed.data.first });
  if (error) return { error: dbMessage(error, "No se pudo armar el plan.") };
  revalidatePath("/panel", "layout");
  return { ok: "Plan de cuotas guardado." };
}
