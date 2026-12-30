"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ email: z.email(), password: z.string().min(1) });

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Ingresá un correo y una contraseña válidos." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: error.code === "invalid_credentials" ? "Correo o contraseña incorrectos." : "No pudimos iniciar sesión. Probá de nuevo en unos minutos." };
  }
  // El botón elegido no da permisos: si no coincide con el rol real, se avisa y no queda la sesión abierta.
  const panel = data.get("panel");
  if (panel === "socio" || panel === "recepcion") {
    const { data: auth } = await supabase.auth.getUser();
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", auth.user!.id).maybeSingle();
    if (profile && (profile.role === "admin") !== (panel === "socio")) {
      await supabase.auth.signOut();
      return { error: profile.role === "admin" ? "Tu usuario es de socio: tocá Panel socio." : "Tu usuario es de recepción: tocá Panel recepcionista." };
    }
  }
  redirect("/panel");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Cierra la sesión actual y abre el ingreso del otro panel. */
export async function switchPanel(data: FormData) {
  const panel = data.get("panel") === "socio" ? "socio" : "recepcion";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/login?panel=${panel}`);
}
