import { z } from "zod";

const optional = (max: number) => z.string().trim().max(max, "Hay un campo demasiado largo.")
  .transform((v) => v || null).optional();

export const contactSchema = z.object({
  birth_date: z.string().refine((v) => !v || (!Number.isNaN(Date.parse(v)) && v >= "1900-01-01" && v <= new Date().toISOString().slice(0, 10)),
    "Revisá la fecha de nacimiento.").transform((v) => v || null),
  nationality: optional(60),
  phone: optional(40),
  email: z.union([z.literal(""), z.email("Correo inválido.")]).transform((v) => v || null),
  address: optional(160),
  city: optional(80),
  emergency_contact_name: optional(100),
  emergency_contact_phone: optional(40),
  notes: optional(1000),
});

export const identitySchema = z.object({
  first_name: z.string().trim().min(1, "Falta el nombre.").max(80),
  last_name: z.string().trim().min(1, "Falta el apellido.").max(80),
  dni: z.string().transform(normalizeDni).refine((v) => /^[A-Z0-9]{6,15}$/.test(v), "DNI o pasaporte inválido."),
});

export function normalizeDni(value: string) {
  return value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

/** Palabras de búsqueda, sin acentos ni caracteres con significado especial en el filtro. */
export function searchTerms(query: string) {
  return query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/(\d)[.\-](?=\d)/g, "$1").split(/[^a-z0-9]+/).filter(Boolean).slice(0, 5);
}
