"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { normalizePhone } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

const text = (max: number) => z.string().trim().max(max, "Hay un campo demasiado largo.");
const schema = z.object({
  whatsapp: text(40), hero_title: text(90), hero_subtitle: text(160), about: text(2000), address: text(160), hours: text(160),
  email: z.union([z.literal(""), z.email("Correo inválido.")]),
  instagram: z.union([z.literal(""), z.string().trim().regex(/^@?[A-Za-z0-9._]{1,30}$/, "Escribí solo el usuario de Instagram.")]),
});

export async function saveSite(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { whatsapp, ...content } = parsed.data;
  const number = whatsapp ? normalizePhone(whatsapp) : null;
  if (whatsapp && !number) return { error: "Escribí el WhatsApp con código de país y área, por ejemplo +54 9 11 …" };
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select("id").single();
  if (!org) return { error: "No se pudo identificar la agencia." };
  const results = await Promise.all([
    supabase.from("organizations").update({ whatsapp_number: number }).eq("id", org.id).select("id"),
    supabase.from("website_content").upsert({ organization_id: org.id, key: "site", content, updated_at: new Date().toISOString() }).select("key"),
  ]);
  if (results.some((r) => r.error || !r.data?.length)) return { error: "No se pudo guardar." };
  revalidatePath("/", "layout");
  return { ok: "Sitio actualizado." };
}
