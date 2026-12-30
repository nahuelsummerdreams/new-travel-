"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { isDemo } from "@/lib/demo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const newUser = z.object({
  full_name: z.string().trim().min(3, "Ingresá nombre y apellido.").max(80),
  email: z.email("Correo inválido."),
  password: z.string().min(10, "La contraseña temporal necesita 10 caracteres o más.").max(72),
  role: z.enum(["admin", "receptionist"]),
});

export async function createUser(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  if (await isDemo()) return { error: "En la demo no se crean usuarios." };
  const parsed = newUser.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const admin = createAdminClient();
  if (!admin) return { error: "Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor." };

  const { full_name, email, password, role } = parsed.data;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) {
    return { error: created.error.code === "email_exists" ? "Ya existe una cuenta con ese correo." : "No se pudo crear la cuenta." };
  }
  // El perfil se crea con la sesión del socio: la base vuelve a verificar el permiso y lo audita.
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_team_member", { p_user_id: created.data.user.id, p_full_name: full_name, p_role: role });
  if (error) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    return { error: "No se pudo crear el perfil; la cuenta no quedó creada." };
  }
  revalidatePath("/panel/usuarios");
  return { ok: `Usuario ${email} creado.` };
}

const change = z.object({ id: z.uuid(), role: z.enum(["admin", "receptionist"]), active: z.enum(["true", "false"]) });

export async function updateUser(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const parsed = change.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Datos inválidos." };
  if (parsed.data.id === me.id) return { error: "No podés cambiar tu propio acceso." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("profiles")
    .update({ role: parsed.data.role, active: parsed.data.active === "true" }).eq("id", parsed.data.id).select("id");
  if (error || !rows?.length) return { error: "No se pudo guardar." };
  revalidatePath("/panel/usuarios");
  return { ok: "Cambios guardados." };
}
