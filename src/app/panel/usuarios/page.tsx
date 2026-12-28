import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/form";
import { requireAdmin, type Profile } from "@/lib/auth";
import { roleLabel } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { createUser, updateUser } from "./actions";

export const metadata: Metadata = { title: "Usuarios" };

export default async function Users() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles")
    .select("id, full_name, email, role, active").order("full_name").returns<Profile[]>();
  if (error) throw new Error("No se pudo leer el equipo.");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-2xl font-semibold">Usuarios</h1>

      <section className="card divide-y divide-slate-100 !py-1">
        {data.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0"><p className="font-medium">{u.full_name}</p>
              <p className="truncate text-sm text-slate-500">{u.email}</p></div>
            {u.id === me.id ? <p className="text-sm text-slate-500">{roleLabel[u.role]} · tu cuenta</p> : (
              <ActionForm action={updateUser} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={u.id} />
                <select key={u.role} className="input !w-auto" name="role" defaultValue={u.role} aria-label={`Rol de ${u.full_name}`}>
                  <option value="admin">Socio</option><option value="receptionist">Recepción</option>
                </select>
                <select key={String(u.active)} className="input !w-auto" name="active" defaultValue={String(u.active)} aria-label={`Acceso de ${u.full_name}`}>
                  <option value="true">Activo</option><option value="false">Bloqueado</option>
                </select>
                <SubmitButton className="btn-ghost">Guardar</SubmitButton>
              </ActionForm>
            )}
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="font-semibold">Nuevo usuario</h2>
        <ActionForm action={createUser} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="full_name">Nombre y apellido</label><input className="input" id="full_name" name="full_name" required /></div>
          <div><label className="label" htmlFor="email">Correo</label><input className="input" id="email" name="email" type="email" required autoComplete="off" /></div>
          <div><label className="label" htmlFor="password">Contraseña temporal</label><input className="input" id="password" name="password" type="password" minLength={10} required autoComplete="new-password" /></div>
          <div><label className="label" htmlFor="role">Rol</label>
            <select className="input" id="role" name="role" defaultValue="receptionist"><option value="receptionist">Recepción</option><option value="admin">Socio</option></select></div>
          <div className="col-span-full"><SubmitButton>Crear usuario</SubmitButton></div>
        </ActionForm>
      </section>
    </div>
  );
}
