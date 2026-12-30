"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { dbMessage } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";

const room = z.object({
  trip_id: z.guid(), room_number: z.string().trim().min(1, "Falta el número.").max(20),
  capacity: z.coerce.number().int().min(1, "Capacidad entre 1 y 20.").max(20, "Capacidad entre 1 y 20."),
});

async function tripOrg(tripId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("trips").select("organization_id").eq("id", tripId).single();
  return { supabase, org: data?.organization_id as string | undefined };
}

const done = (ok: string): FormState => { revalidatePath("/panel", "layout"); return { ok }; };

export async function saveRoom(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = room.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const id = z.guid().safeParse(data.get("id"));
  const { supabase, org } = await tripOrg(parsed.data.trip_id);
  if (!org) return { error: "Salida inexistente." };
  const result = id.success
    ? await supabase.from("rooms").update(parsed.data).eq("id", id.data).select("id")
    : await supabase.from("rooms").insert({ ...parsed.data, organization_id: org }).select("id");
  if (result.error?.code === "23505") return { error: "Ya existe una habitación con ese número." };
  if (result.error || !result.data.length) return { error: result.error ? dbMessage(result.error, "No se pudo guardar.") : "No se pudo guardar." };
  return done(id.success ? "Habitación actualizada." : "Habitación creada.");
}

export async function deleteRoom(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.guid().safeParse(data.get("id"));
  if (!id.success) return { error: "Habitación inválida." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("rooms").delete().eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: "No se pudo quitar." };
  return done("Habitación quitada.");
}

export async function assign(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ trip_id: z.guid(), room_id: z.guid(), passenger_id: z.guid("Elegí un pasajero.") }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, org } = await tripOrg(parsed.data.trip_id);
  if (!org) return { error: "Salida inexistente." };
  const { error } = await supabase.from("room_assignments").insert({ ...parsed.data, organization_id: org });
  if (error?.code === "23505") return { error: "Ese pasajero ya tiene habitación." };
  if (error) return { error: dbMessage(error, "No se pudo asignar.") };
  return done("Pasajero asignado.");
}

export async function unassign(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ trip_id: z.guid(), passenger_id: z.guid() }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("room_assignments").delete()
    .eq("trip_id", parsed.data.trip_id).eq("passenger_id", parsed.data.passenger_id).select("passenger_id");
  if (error || !rows?.length) return { error: "No se pudo quitar." };
  return done("Pasajero quitado de la habitación.");
}
