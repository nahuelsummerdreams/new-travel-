/** Convierte un teléfono argentino escrito de cualquier forma a formato internacional; null si no alcanza. */
export function toWhatsApp(phone: string | null | undefined): string | null {
  let d = (phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (!d) return null;
  if (d.startsWith("54")) return d.length >= 12 && d.length <= 13 ? (d.startsWith("549") ? d : `549${d.slice(2)}`) : null;
  d = d.replace(/^0/, "");
  // "11 15 2345 6789": se quita el 15 de celular que va después del código de área.
  if (d.length === 12) d = d.replace(/^(\d{2,4})15(\d{6,8})$/, "$1$2");
  return d.length === 10 ? `549${d}` : null;
}
