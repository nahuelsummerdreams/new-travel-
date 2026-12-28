import type { Metadata } from "next";
import Link from "next/link";
import { Area, Field } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import type { SiteContent } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { saveSite } from "./actions";

export const metadata: Metadata = { title: "Sitio web" };

export default async function WebSettings() {
  await requireAdmin();
  const supabase = await createClient();
  const [org, content] = await Promise.all([
    supabase.from("organizations").select("whatsapp_number").single(),
    supabase.from("website_content").select("content").eq("key", "site").maybeSingle(),
  ]);
  if (org.error || content.error) throw new Error("No se pudo leer la configuración.");
  const c = (content.data?.content ?? {}) as SiteContent;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Sitio web</h1>
        <Link className="btn-ghost" href="/" target="_blank">Ver la web</Link>
      </header>
      {!org.data.whatsapp_number && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Falta el WhatsApp: sin él, la web no muestra los botones de consulta.</p>}
      <ActionForm action={saveSite} className="card grid gap-4 sm:grid-cols-2">
        <Field name="whatsapp" label="WhatsApp (con código de país)" value={org.data.whatsapp_number} inputMode="tel" />
        <Field name="instagram" label="Usuario de Instagram" value={c.instagram} />
        <Field name="hero_title" label="Título de portada" value={c.hero_title} placeholder="Tu próximo viaje ya tiene fecha." wide />
        <Field name="hero_subtitle" label="Bajada de portada" value={c.hero_subtitle} wide />
        <Area name="about" label="Nosotros" value={c.about} rows={5} />
        <Field name="address" label="Dirección" value={c.address} />
        <Field name="hours" label="Horarios de atención" value={c.hours} />
        <Field name="email" label="Correo de contacto" type="email" value={c.email} />
        <div className="col-span-full"><SubmitButton>Guardar sitio</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
