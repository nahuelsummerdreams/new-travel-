import "server-only";
import { createClient } from "@/lib/supabase/server";

export const demoUsers = { socio: "demo-socio@demo.newtravel.local", recepcion: "demo-recepcion@demo.newtravel.local" } as const;

/** La agencia de demostración es de acceso abierto: algunas acciones quedan deshabilitadas. */
export async function isDemo() {
  const { data } = await (await createClient()).from("organizations").select("slug").single();
  return data?.slug === "demo";
}
