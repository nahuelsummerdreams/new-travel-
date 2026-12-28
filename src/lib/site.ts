export const ORG_SLUG = process.env.NEXT_PUBLIC_ORG_SLUG || "new-travel";

export type SiteContent = {
  hero_title?: string; hero_subtitle?: string; about?: string; address?: string; hours?: string; email?: string; instagram?: string;
};
export type Site = { name: string; whatsapp: string | null; content: SiteContent };

export const photoUrl = (path: string) => path.startsWith("/") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/package-photos/${path}`;

/** Deja solo dígitos; devuelve null si no parece un número internacional. */
export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export const whatsappLink = (number: string, message: string) => `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
