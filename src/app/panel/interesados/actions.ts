"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const lead = z.object({
  name: z.string().trim().min(2, "Escribí el nombre.").max(120),
  phone: z.string().trim().max(40),
  interest: z.string().trim().max(160),
  notes: z.string().trim().max(1000),
  follow_up_on: z.union([z.literal(""), z.iso.date()]),
});
const clean = (v: z.infer<typeof lead>) => ({
  name: v.name, phone: v.phone || null, interest: v.interest || null, notes: v.notes || null, follow_up_on: v.follow_up_on || null,
});

export async function addLead(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const parsed = lead.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const { error } = await supabase.from("leads").insert({ ...clean(parsed.data), organization_id: org.id });
  if (error) return { error: "No se pudo anotar." };
  revalidatePath("/panel", "layout");
  return { ok: "Interesado anotado." };
}

export async function updateLead(_: FormState, data: FormData): Promise<FormState> {
  await requireProfile();
  const id = z.guid().safeParse(data.get("id"));
  const parsed = z.object({ status: z.enum(["open", "won", "lost"]), follow_up_on: z.union([z.literal(""), z.iso.date()]), notes: z.string().trim().max(1000) })
    .safeParse(Object.fromEntries(data));
  if (!id.success || !parsed.success) return { error: "Revisá los datos." };
  const supabase = await createClient();
  const { status, follow_up_on, notes } = parsed.data;
  const { error } = await supabase.from("leads")
    .update({ status, follow_up_on: follow_up_on || null, notes: notes || null, updated_at: new Date().toISOString() }).eq("id", id.data);
  if (error) return { error: "No se pudo guardar." };
  revalidatePath("/panel", "layout");
  return { ok: "Guardado." };
}
