"use server";

import { redirect } from "next/navigation";
import { demoUsers } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";

export async function enterDemo(data: FormData) {
  const role = data.get("rol") === "socio" ? "socio" : "recepcion";
  const password = process.env.DEMO_PASSWORD;
  if (!password) redirect("/demo?error=1");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: demoUsers[role], password });
  if (error) redirect("/demo?error=1");
  redirect("/panel");
}
