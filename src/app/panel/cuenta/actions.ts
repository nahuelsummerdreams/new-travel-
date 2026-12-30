"use server";

import type { FormState } from "@/components/form";
import { requireProfile } from "@/lib/auth";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  if (await isDemo()) return { error: "En la demo no se puede cambiar la contraseña." };
  const password = String(data.get("password") ?? "");
  if (password.length < 10 || password.length > 72) return { error: "Usá entre 10 y 72 caracteres." };
  if (password !== data.get("confirm")) return { error: "Las contraseñas no coinciden." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "Elegí una contraseña distinta a la actual." : "No se pudo cambiar. Volvé a iniciar sesión y probá de nuevo." };
  return { ok: "Contraseña actualizada." };
}
