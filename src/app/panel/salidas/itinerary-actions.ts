"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const optional = (max: number) => z.string().trim().max(max, "Hay un campo demasiado largo.").transform((v) => v || null);
const activity = z.object({
  trip_id: z.uuid(), activity_date: z.iso.date("Falta la fecha."), activity_time: z.string().transform((v) => v || null),
  title: z.string().trim().min(2, "Falta la actividad.").max(120), location: optional(160), description: optional(1000), notes: optional(500),
});

export async function saveActivity(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = activity.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const id = z.uuid().safeParse(data.get("id"));
  const supabase = await createClient();
  const { data: trip } = await supabase.from("trips").select("organization_id, departure_date, return_date").eq("id", parsed.data.trip_id).single();
  if (!trip) return { error: "Salida inexistente." };
  if (parsed.data.activity_date < trip.departure_date || parsed.data.activity_date > trip.return_date) {
    return { error: "La fecha está fuera de las fechas del viaje." };
  }
  const result = id.success
    ? await supabase.from("trip_itinerary").update(parsed.data).eq("id", id.data).select("id")
    : await supabase.from("trip_itinerary").insert({ ...parsed.data, organization_id: trip.organization_id }).select("id");
  if (result.error || !result.data.length) return { error: "No se pudo guardar la actividad." };
  revalidatePath("/panel", "layout");
  return { ok: id.success ? "Actividad actualizada." : "Actividad agregada." };
}

export async function deleteActivity(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.uuid().safeParse(data.get("id"));
  if (!id.success) return { error: "Actividad inválida." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("trip_itinerary").delete().eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: "No se pudo quitar." };
  revalidatePath("/panel", "layout");
  return { ok: "Actividad quitada." };
}
