import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { publicEnv } from "@/lib/env";
import type { Currency } from "@/lib/format";
import { ORG_SLUG, type Site } from "@/lib/site";

export type PublicPackage = {
  id: string; name: string; destination: string; description: string | null; photo_paths: string[]; transport: string | null;
  hotel: string | null; meal_plan: string | null; included: string[]; excluded: string[]; duration_days: number | null;
  reference_price: number | null; currency: Currency; terms: string | null; featured: boolean; is_offer: boolean;
};
export type PublicTrip = {
  id: string; package_id: string; name: string; departure_date: string; return_date: string; hotel: string | null;
  transport: string | null; price_per_passenger: number; currency: Currency; sold_out: boolean; few_left: boolean; confirmed: boolean;
};

/** Cliente anónimo sin cookies: la web pública solo puede llamar a las funciones comerciales. */
async function call<T>(fn: string): Promise<T> {
  const { url, key } = publicEnv();
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc(fn, { p_org_slug: ORG_SLUG });
  if (error) throw new Error("No se pudo cargar la información.");
  return data as T;
}

export const getSite = cache(async () => (await call<Site | null>("public_site")) ?? { name: "New Travel", whatsapp: null, content: {} });
export const getPackages = cache(() => call<PublicPackage[]>("public_packages"));
export const getTrips = cache(() => call<PublicTrip[]>("public_trips"));
