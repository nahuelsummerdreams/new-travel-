export const documentType = { dni: "DNI", passport: "Pasaporte", authorization: "Autorización", other: "Otro" } as const;
export const documentStatus = { complete: "Completa", pending: "Pendiente", expired: "Vencida", missing: "No presentada" } as const;
export type DocStatus = keyof typeof documentStatus;
export type DocType = keyof typeof documentType;

export const allowedFiles = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" } as const;
export const MAX_FILE = 10 * 1024 * 1024;

type Doc = { doc_type: DocType; status: DocStatus; expires_on: string | null; created_at: string };

/** Un documento con vencimiento pasado está vencido aunque se haya cargado como completo. */
export const effectiveStatus = (doc: { status: DocStatus; expires_on: string | null }, today: string): DocStatus =>
  doc.expires_on && doc.expires_on < today ? "expired" : doc.status;

const severity: DocStatus[] = ["expired", "missing", "pending", "complete"];

/** Situación del pasajero: manda el documento más reciente de cada tipo; el peor de ellos define el estado. */
export function passengerStatus(docs: Doc[], today: string): DocStatus {
  const latest = new Map<DocType, Doc>();
  for (const d of [...docs].sort((a, b) => a.created_at.localeCompare(b.created_at))) latest.set(d.doc_type, d);
  if (latest.size === 0) return "missing";
  const states = [...latest.values()].map((d) => effectiveStatus(d, today));
  return severity.find((s) => states.includes(s))!;
}
