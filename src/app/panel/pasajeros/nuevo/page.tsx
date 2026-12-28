import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/form";
import { PassengerFields } from "@/components/passenger-fields";
import { requireProfile } from "@/lib/auth";
import { createPassenger } from "../actions";

export const metadata: Metadata = { title: "Nuevo pasajero" };

export default async function NewPassenger() {
  const profile = await requireProfile();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/pasajeros">← Pasajeros</Link>
      <h1 className="text-2xl font-semibold">Nuevo pasajero</h1>
      {profile.role !== "admin" && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Revisá nombre, apellido y DNI antes de guardar: después solo un socio puede corregirlos.</p>
      )}
      <ActionForm action={createPassenger} className="card grid gap-6">
        <PassengerFields />
        <div className="col-span-full"><SubmitButton>Guardar pasajero</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
