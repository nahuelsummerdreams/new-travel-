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
  redirect("/panel");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
