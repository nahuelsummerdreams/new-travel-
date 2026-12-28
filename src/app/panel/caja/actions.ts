"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { parseAmount } from "@/lib/catalog";
import { dbMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

const movement = z.object({
  kind: z.enum(["income", "expense", "refund", "adjustment_in", "adjustment_out"], "Elegí el tipo."),
  concept: z.string().trim().min(3, "Escribí el concepto.").max(160), currency: z.enum(["ARS", "USD"]),
  method: z.enum(["cash", "transfer", "card", "other"], "Elegí el medio."), moved_on: z.iso.date("Falta la fecha."),
  reservation: z.union([z.literal(""), z.coerce.number().int().positive("Número de reserva inválido.")]),
});

export async function addMovement(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = movement.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const amount = parseAmount(String(data.get("amount") ?? ""));
  if (!amount || Number(amount) <= 0) return { error: "Ingresá un importe válido." };
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const { reservation, ...values } = parsed.data;
  let reservation_id: string | null = null;
  if (reservation !== "") {
    const { data: r } = await supabase.from("reservations").select("id").eq("number", reservation).maybeSingle();
    if (!r) return { error: "No existe esa reserva." };
    reservation_id = r.id;
  }
  if (values.kind === "refund" && !reservation_id) return { error: "Indicá el número de la reserva que se devuelve." };
  const { error } = await supabase.from("cash_movements").insert({ ...values, amount, reservation_id, organization_id: org.id });
  if (error) return { error: dbMessage(error, "No se pudo registrar.") };
  revalidatePath("/panel", "layout");
  return { ok: "Movimiento registrado." };
}

export async function voidMovement(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.uuid().safeParse(data.get("id"));
  if (!id.success) return { error: "Movimiento inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_cash_movement", { p_id: id.data, p_reason: String(data.get("reason") ?? "") });
  if (error) return { error: dbMessage(error, "No se pudo anular.") };
  revalidatePath("/panel", "layout");
  return { ok: "Movimiento anulado." };
}
