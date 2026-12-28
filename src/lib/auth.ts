import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/roles";

export type Profile = { id: string; full_name: string; email: string; role: Role; active: boolean };

export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from("profiles").select("id, full_name, email, role, active").eq("id", user.id).maybeSingle<Profile>();
  if (error) throw new Error("No se pudo leer el perfil del usuario.");
  return { user, profile: data };
});

/** Exige sesión y perfil activo. */
export async function requireProfile(): Promise<Profile> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.profile?.active) redirect("/login?motivo=sin-acceso");
  return session.profile;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "admin") redirect("/panel");
  return profile;
}
