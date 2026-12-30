"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin, requireProfile } from "@/lib/auth";
import { dbMessage } from "@/lib/db-errors";
import { contactSchema, identitySchema } from "@/lib/passengers";
import { createClient } from "@/lib/supabase/server";

const fields = (data: FormData) => Object.fromEntries(data) as Record<string, string>;

async function duplicate(dni: string): Promise<FormState> {
  const supabase = await createClient();
  const { data } = await supabase.from("passengers").select("id, first_name, last_name").eq("dni", dni).maybeSingle();
  return {
    error: data ? `Ya existe un pasajero con DNI ${dni}: ${data.last_name}, ${data.first_name}.` : "Ya existe un pasajero con ese DNI.",
    link: data ? { href: `/panel/pasajeros/${data.id}`, label: "Abrir su ficha" } : undefined,
  };
}

export async function createPassenger(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = identitySchema.extend(contactSchema.shape).safeParse(fields(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!parsed.data.birth_date) return { error: "Falta la fecha de nacimiento." };
  const supabase = await createClient();
  const viaje = z.object({
    package: z.union([z.literal(""), z.guid()]), trip: z.union([z.literal(""), z.guid()]), room: z.enum(["", "1", "2", "3", "4"]), companions: z.array(z.guid()),
  }).safeParse({ package: data.get("package") ?? "", trip: data.get("trip") ?? "", room: data.get("room") ?? "", companions: data.getAll("companion") });
  if (!viaje.success) return { error: "Revisá los datos del viaje." };
  const { package: packageId, trip, room, companions } = viaje.data;
  if (trip && room && companions.length + 1 > Number(room)) return { error: "Son más pasajeros que las camas de esa habitación." };
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const { data: row, error } = await supabase.from("passengers")
    .insert({ ...parsed.data, organization_id: org.id }).select("id").single();
  if (error?.code === "23505") return duplicate(parsed.data.dni);
  if (error) return { error: "No se pudo guardar el pasajero." };
  revalidatePath("/panel", "layout");
  if (!trip) {
    // Eligió paquete pero no hay fecha: queda como interesado para escribirle cuando se cargue la salida.
    if (packageId) {
      const { data: pack } = await supabase.from("packages").select("name").eq("id", packageId).maybeSingle();
      const saved = pack && await supabase.from("leads").insert({
        organization_id: org.id, name: `${parsed.data.first_name} ${parsed.data.last_name}`, phone: parsed.data.phone || null,
        interest: pack.name, notes: "Pasajero cargado, falta fecha de salida.",
      });
      if (!saved || saved.error) {
        return { error: "El pasajero quedó registrado, pero no se pudo anotar el paquete. Anotalo en Interesados.", link: { href: "/panel/interesados", label: "Ir a Interesados" } };
      }
      redirect(`/panel/pasajeros/${row.id}?alta=1&interes=1`);
    }
    redirect(`/panel/pasajeros/${row.id}?alta=1`);
  }
  const enrolled = await supabase.rpc("enroll_passengers", {
    p_trip_id: trip, p_passenger_ids: [row.id, ...companions], p_holder_id: row.id, p_room_capacity: room ? Number(room) : null,
  });
  if (enrolled.error) {
    // La persona ya quedó registrada: se avisa y se ofrece continuar desde su ficha, sin volver a cargarla.
    return { error: `El pasajero quedó registrado, pero no se pudo inscribir en el viaje: ${dbMessage(enrolled.error, "error inesperado")}.`,
      link: { href: `/panel/pasajeros/${row.id}`, label: "Abrir su ficha" } };
  }
  redirect(`/panel/reservas/${enrolled.data}?alta=1`);
}

export async function updatePassenger(_: FormState, data: FormData): Promise<FormState> {
  const profile = await requireProfile();
  const id = z.guid().safeParse(data.get("id"));
  if (!id.success) return { error: "Pasajero inválido." };
  // Recepción solo envía datos de contacto; además la base rechaza cambios de identidad.
  const schema = profile.role === "admin" ? identitySchema.extend(contactSchema.shape) : contactSchema;
  const parsed = schema.safeParse(fields(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("passengers").update(parsed.data).eq("id", id.data).select("id");
  if (error?.code === "23505" && "dni" in parsed.data) return duplicate(String(parsed.data.dni));
  if (error || !rows?.length) return { error: "No se pudieron guardar los cambios." };
  revalidatePath("/panel", "layout");
  return { ok: "Cambios guardados." };
}

export async function setArchived(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = z.guid().safeParse(data.get("id"));
  if (!id.success) return { error: "Pasajero inválido." };
  const archive = data.get("archive") === "1";
  const supabase = await createClient();
  const { data: rows, error } = await supabase.from("passengers")
    .update({ archived_at: archive ? new Date().toISOString() : null }).eq("id", id.data).select("id");
  if (error || !rows?.length) return { error: "No se pudo completar la acción." };
  revalidatePath("/panel", "layout");
  return { ok: archive ? "Pasajero archivado." : "Pasajero restaurado." };
}
