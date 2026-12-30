"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { tripSchema } from "@/lib/catalog";
import { dbMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

export async function saveTrip(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = tripSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const id = z.guid().safeParse(data.get("id"));
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const row = { ...parsed.data, updated_at: new Date().toISOString() };
  const result = id.success
    ? await supabase.from("trips").update(row).eq("id", id.data).select("id").single()
    : await supabase.from("trips").insert({ ...row, organization_id: org.id }).select("id").single();
  if (result.error) return { error: dbMessage(result.error, "No se pudo guardar la salida.") };
  revalidatePath("/panel", "layout");
  if (!id.success) redirect(`/panel/salidas/${result.data.id}`);
  return { ok: "Cambios guardados." };
}

export async function deleteTrip(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.guid().safeParse(data.get("id"));
  if (!id.success || data.get("confirm") !== "on") return { error: "Marcá la confirmación para eliminar." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("trips").delete().eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: error ? dbMessage(error, "No se pudo eliminar.") : "No se pudo eliminar." };
  revalidatePath("/panel", "layout");
  redirect("/panel/salidas");
}
