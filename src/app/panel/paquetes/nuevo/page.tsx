import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/form";
import { PackageFields } from "@/components/package-fields";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { savePackage } from "../actions";

export const metadata: Metadata = { title: "Nuevo paquete" };

export default async function NewPackage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("destinations").select("name").order("name");
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/paquetes">← Paquetes</Link>
      <h1 className="text-2xl font-semibold">Nuevo paquete</h1>
      <ActionForm action={savePackage} className="card grid gap-4 sm:grid-cols-2">
        <PackageFields destinations={data?.map((d) => d.name) ?? []} />
        <div className="col-span-full"><SubmitButton>Guardar paquete</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
