"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { dbMessage } from "@/lib/db-errors";
import { allowedFiles } from "@/lib/documents";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "passenger-documents";

/** El archivo se sube directo desde el navegador (Vercel limita el cuerpo de las acciones a 4,5 MB). */
export async function prepareUpload(passengerId: string, mime: string): Promise<{ path: string; token: string } | { error: string }> {
  await requireProfile();
  const id = z.guid().safeParse(passengerId);
  const ext = allowedFiles[mime as keyof typeof allowedFiles];
  if (!id.success || !ext) return { error: "Formato no admitido. Usá JPG, PNG, WebP o PDF." };
  const supabase = await createClient();
  const { data: p } = await supabase.from("passengers").select("organization_id").eq("id", id.data).single();
  if (!p) return { error: "Pasajero inexistente." };
  const path = `${p.organization_id}/${id.data}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) return { error: "No se pudo preparar la carga." };
  return { path, token: data.token };
}

const record = z.object({
  passenger_id: z.guid(), doc_type: z.enum(["dni", "passport", "authorization", "other"]),
  status: z.enum(["complete", "pending", "expired", "missing"]),
  expires_on: z.union([z.literal("").transform(() => null), z.iso.date("Fecha de vencimiento inválida.")]),
  notes: z.string().trim().max(500).transform((v) => v || null),
  storage_path: z.string().transform((v) => v || null),
});

export async function saveDocument(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = record.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: p } = await supabase.from("passengers").select("organization_id").eq("id", parsed.data.passenger_id).single();
  if (!p) return { error: "Pasajero inexistente." };
  const { storage_path } = parsed.data;
  if (storage_path && !storage_path.startsWith(`${p.organization_id}/${parsed.data.passenger_id}/`)) return { error: "Archivo inválido." };
  const { error } = await supabase.from("passenger_documents").insert({ ...parsed.data, organization_id: p.organization_id });
  if (error) {
    if (storage_path) await supabase.storage.from(BUCKET).remove([storage_path]);
    return { error: dbMessage(error, "No se pudo guardar el documento.") };
  }
  revalidatePath("/panel", "layout");
  return { ok: "Documento registrado." };
}

export async function updateDocument(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = record.pick({ status: true, expires_on: true }).extend({ id: z.guid() }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("passenger_documents").update(values).eq("id", id).select("id");
  if (error || !rows?.length) return { error: "No se pudo guardar." };
  revalidatePath("/panel", "layout");
  return { ok: "Documento actualizado." };
}

export async function deleteDocument(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.guid().safeParse(data.get("id"));
  if (!id.success || data.get("confirm") !== "on") return { error: "Marcá la confirmación para eliminar." };
  const supabase = await createClient();
  const { data: doc } = await supabase.from("passenger_documents").select("storage_path").eq("id", id.data).single();
  if (!doc) return { error: "Documento inexistente." };
  if (doc.storage_path) {
    const { error } = await supabase.storage.from(BUCKET).remove([doc.storage_path]);
    if (error) return { error: "No se pudo borrar el archivo." };
  }
  const { data: rows, error } = await supabase.from("passenger_documents").delete().eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: "No se pudo eliminar." };
  revalidatePath("/panel", "layout");
  return { ok: "Documento eliminado." };
}
