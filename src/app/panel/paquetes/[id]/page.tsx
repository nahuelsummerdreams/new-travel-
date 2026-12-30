import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteForm } from "@/components/delete-form";
import { Badge } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { PackageFields, type Package } from "@/components/package-fields";
import { PhotoManager } from "@/components/photo-manager";
import { requireProfile } from "@/lib/auth";
import { tripStatus, type TripStatus } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { deletePackage, duplicatePackage, savePackage } from "../actions";

export const metadata: Metadata = { title: "Paquete" };

export default async function PackagePage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const [pack, trips, destinations] = await Promise.all([
    supabase.from("packages").select("*, destinations(name)").eq("id", id.data).maybeSingle<Package>(),
    supabase.from("trips").select("id, name, departure_date, status").eq("package_id", id.data).order("departure_date"),
    supabase.from("destinations").select("name").order("name"),
  ]);
  if (pack.error || trips.error || destinations.error) throw new Error("No se pudo leer el paquete.");
  const p = pack.data;
  if (!p) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="text-sm text-brand-600 hover:underline" href="/panel/paquetes">← Paquetes</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{p.name}</h1>
        {isAdmin && (
          <ActionForm action={duplicatePackage}><input type="hidden" name="id" value={p.id} />
            <SubmitButton className="btn-ghost">Duplicar</SubmitButton></ActionForm>
        )}
      </header>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Salidas</h2>
          {isAdmin && p.status !== "archived" && <Link className="btn-ghost" href={`/panel/salidas/nueva?paquete=${p.id}`}>Agregar salida</Link>}
        </div>
        {trips.data.length === 0 ? <p className="mt-2 text-sm text-slate-500">Este paquete todavía no tiene fechas.</p> : (
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {trips.data.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link className="font-medium text-brand-600 hover:underline" href={`/panel/salidas/${t.id}`}>{formatDate(t.departure_date)} · {t.name}</Link>
                <Badge>{tripStatus[t.status as TripStatus]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ActionForm action={savePackage} className="card grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="id" value={p.id} />
        <fieldset disabled={!isAdmin} className="col-span-full grid gap-4 sm:grid-cols-2">
          <PackageFields value={p} destinations={destinations.data.map((d) => d.name)} />
        </fieldset>
        {isAdmin && <div className="col-span-full"><SubmitButton>Guardar cambios</SubmitButton></div>}
      </ActionForm>
      {isAdmin && <PhotoManager packageId={p.id} paths={p.photo_paths} />}
      {isAdmin && <DeleteForm id={p.id} label="Eliminar paquete" action={deletePackage} />}
    </div>
  );
}
