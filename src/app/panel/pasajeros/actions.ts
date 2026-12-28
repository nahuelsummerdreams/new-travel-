"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { contactSchema, identitySchema } from "@/lib/passengers";
import { createClient } from "@/lib/supabase/server";

const fields = (data: FormData) => Object.fromEntries(data) as Record<string, string>;

async function duplicate(dni: string): Promise<FormState> {
  const supabase = await createClient();
  const { data } = await supabase.from("passengers").select("id, first_name, last_name").eq("dni", dni).maybeSingle();
  return {
    error: data ? `Ya existe un pasajero con DNI ${dni}: ${data.last_name}, ${data.first_name}.` : "Ya existe un pasajero con ese DNI.",
    link: data ? { href: `/panel/pasajeros/${data.id}`, label: "Abrir su ficha" } : undefined,
  };
}

export async function createPassenger(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = identitySchema.extend(contactSchema.shape).safeParse(fields(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const { data: row, error } = await supabase.from("passengers")
    .insert({ ...parsed.data, organization_id: org.id }).select("id").single();
  if (error?.code === "23505") return duplicate(parsed.data.dni);
  if (error) return { error: "No se pudo guardar el pasajero." };
  revalidatePath("/panel", "layout");
  redirect(`/panel/pasajeros/${row.id}?alta=1`);
}

export async function updatePassenger(_: FormState, data: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const id = z.uuid().safeParse(data.get("id"));
  if (!id.success) return { error: "Pasajero inválido." };
  // Recepción solo envía datos de contacto; además la base rechaza cambios de identidad.
  const schema = profile.role === "admin" ? identitySchema.extend(contactSchema.shape) : contactSchema;
  const parsed = schema.safeParse(fields(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("passengers").update(parsed.data).eq("id", id.data).select("id");
  if (error?.code === "23505" && "dni" in parsed.data) return duplicate(String(parsed.data.dni));
  if (error || !rows?.length) return { error: "No se pudieron guardar los cambios." };
  revalidatePath("/panel", "layout");
  return { ok: "Cambios guardados." };
}

export async function setArchived(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.uuid().safeParse(data.get("id"));
  if (!id.success) return { error: "Pasajero inválido." };
  const archive = data.get("archive") === "1";
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("passengers")
    .update({ archived_at: archive ? new Date().toISOString() : null }).eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: "No se pudo completar la acción." };
  revalidatePath("/panel", "layout");
  return { ok: archive ? "Pasajero archivado." : "Pasajero restaurado." };
}
