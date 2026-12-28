"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { loadListing } from "@/lib/listing-data";
import { createClient } from "@/lib/supabase/server";

export async function createVersion(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.uuid().safeParse(data.get("trip_id"));
  if (!id.success) return { error: "Salida inválida." };
  const listing = await loadListing(id.data, false);
  if (!listing?.rows.length) return { error: "No hay pasajeros para generar el listado." };
  const supabase = await createClient();
  // La base asigna el número de versión, el autor y la fecha.
  const { data: row, error } = await supabase.from("passenger_list_versions")
    .insert({ organization_id: listing.trip.organization_id, trip_id: id.data, version: 0, snapshot: listing.rows })
    .select("version").single();
  if (error) return { error: "No se pudo generar la versión." };
  revalidatePath("/panel", "layout");
  return { ok: `Versión ${row.version} generada.` };
}
