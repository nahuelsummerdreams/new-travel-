import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

/** Service role: saltea RLS. Usar solo para altas de cuentas, después de verificar que quien pide es socio. */
export function createAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return null;
  return createClient(publicEnv().url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
