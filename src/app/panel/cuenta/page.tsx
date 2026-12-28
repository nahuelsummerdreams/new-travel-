import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/form";
import { requireProfile } from "@/lib/auth";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function Account() {
  const profile = await requireProfile();
  return (
    <div className="max-w-md space-y-6">
      <div><h1 className="text-2xl font-semibold">Mi cuenta</h1><p className="text-sm text-slate-500">{profile.email}</p></div>
      <ActionForm action={changePassword} className="card grid gap-4">
        <h2 className="font-semibold">Cambiar contraseña</h2>
        <div><label className="label" htmlFor="password">Nueva contraseña</label><input className="input" id="password" name="password" type="password" minLength={10} required autoComplete="new-password" /></div>
        <div><label className="label" htmlFor="confirm">Repetirla</label><input className="input" id="confirm" name="confirm" type="password" minLength={10} required autoComplete="new-password" /></div>
        <SubmitButton>Actualizar</SubmitButton>
      </ActionForm>
    </div>
  );
}
