"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "package-photos";
const MAX_PHOTOS = 8;

async function load(packageId: string) {
  const id = z.guid().parse(packageId);
  const supabase = await createClient();
  const { data } = await supabase.from("packages").select("organization_id, photo_paths").eq("id", id).single();
  return { id, supabase, pack: data as { organization_id: string; photo_paths: string[] } | null };
}

export async function preparePhoto(packageId: string): Promise<{ path: string; token: string } | { error: string }> {
  await requireAdmin();
  const { id, supabase, pack } = await load(packageId);
  if (!pack) return { error: "Paquete inexistente." };
  if (pack.photo_paths.length >= MAX_PHOTOS) return { error: `Hasta ${MAX_PHOTOS} fotos por paquete.` };
  const path = `${pack.organization_id}/${id}/${crypto.randomUUID()}.webp`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  return error ? { error: "No se pudo preparar la carga." } : { path, token: data.token };
}

export async function attachPhoto(packageId: string, path: string): Promise<FormState> {
  await requireAdmin();
  const { id, supabase, pack } = await load(packageId);
  if (!pack || !path.startsWith(`${pack.organization_id}/${id}/`)) return { error: "Foto inválida." };
  const { error } = await supabase.from("packages").update({ photo_paths: [...pack.photo_paths, path], updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { error: "No se pudo guardar la foto." };
  revalidatePath("/", "layout");
  return { ok: "Foto agregada." };
}

/** action = "cover" la pone primera; "remove" la quita (y borra el archivo si ningún otro paquete lo usa). */
export async function changePhoto(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const { id, supabase, pack } = await load(String(data.get("id")));
  const path = String(data.get("path"));
  if (!pack?.photo_paths.includes(path)) return { error: "Foto inexistente." };
  const rest = pack.photo_paths.filter((p) => p !== path);
  const remove = data.get("action") === "remove";
  const { error } = await supabase.from("packages").update({ photo_paths: remove ? rest : [path, ...rest] }).eq("id", id);
  if (error) return { error: "No se pudo guardar." };
  if (remove) {
    const { count } = await supabase.from("packages").select("id", { count: "exact", head: true }).contains("photo_paths", [path]);
    if (count === 0) await supabase.storage.from(BUCKET).remove([path]);
  }
  revalidatePath("/", "layout");
  return { ok: remove ? "Foto quitada." : "Portada actualizada." };
}
