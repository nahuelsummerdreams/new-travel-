"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { packageSchema } from "@/lib/catalog";
import { dbMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

async function destinationId(supabase: Awaited<ReturnType<typeof createClient>>, orgId: string, name: string) {
  const { data } = await supabase.from("destinations").select("id, name");
  const found = data?.find((d) => d.name.localeCompare(name, "es", { sensitivity: "base" }) === 0);
  if (found) return found.id as string;
  const { data: row } = await supabase.from("destinations").insert({ organization_id: orgId, name }).select("id").single();
  return row?.id as string | undefined;
}

export async function savePackage(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = packageSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const id = z.uuid().safeParse(data.get("id"));
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const { destination, ...values } = parsed.data;
  const destination_id = await destinationId(supabase, org.id, destination);
  if (!destination_id) return { error: "No se pudo guardar el destino." };
  const row = { ...values, destination_id, updated_at: new Date().toISOString() };

  const result = id.success
    ? await supabase.from("packages").update(row).eq("id", id.data).select("id").single()
    : await supabase.from("packages").insert({ ...row, organization_id: org.id }).select("id").single();
  if (result.error) return { error: dbMessage(result.error, "No se pudo guardar el paquete.") };
  revalidatePath("/panel", "layout");
  if (!id.success) redirect(`/panel/paquetes/${result.data.id}`);
  return { ok: "Cambios guardados." };
}

export async function duplicatePackage(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.uuid().safeParse(data.get("id"));
  if (!id.success) return { error: "Paquete inválido." };
  const supabase = await createClient();
  const { data: source } = await supabase.from("packages").select("*").eq("id", id.data).single();
  if (!source) return { error: "Paquete inexistente." };
  const { id: _id, created_at: _c, updated_at: _u, ...copy } = source;
  const { data: row, error } = await supabase.from("packages")
    .insert({ ...copy, name: `${source.name} (copia)`, status: "draft", published: false, featured: false, is_offer: false }).select("id").single();
  if (error) return { error: "No se pudo duplicar." };
  revalidatePath("/panel", "layout");
  redirect(`/panel/paquetes/${row.id}`);
}

export async function deletePackage(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.uuid().safeParse(data.get("id"));
  if (!id.success || data.get("confirm") !== "on") return { error: "Marcá la confirmación para eliminar." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("packages").delete().eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: error ? dbMessage(error, "No se pudo eliminar.") : "No se pudo eliminar." };
  revalidatePath("/panel", "layout");
  redirect("/panel/paquetes");
}
