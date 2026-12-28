import { deleteDocument, updateDocument } from "@/app/panel/documentacion/actions";
import { DocumentUpload } from "@/components/document-upload";
import { Badge, Field, Select } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { documentStatus, documentType, effectiveStatus, type DocStatus, type DocType } from "@/lib/documents";
import { formatDate, todayInArgentina } from "@/lib/format";

export type Document = {
  id: string; doc_type: DocType; status: DocStatus; expires_on: string | null; notes: string | null;
  storage_path: string | null; created_at: string;
};
export const statusTone: Record<DocStatus, "green" | "orange" | "red" | "slate"> = { complete: "green", pending: "orange", expired: "red", missing: "slate" };

export function Documents({ passengerId, items, isAdmin }: { passengerId: string; items: Document[]; isAdmin: boolean }) {
  const today = todayInArgentina();
  return (
    <section className="card" aria-label="Documentación">
      <h2 className="font-semibold">Documentación</h2>
      {items.length === 0 ? <p className="mt-2 text-sm text-slate-500">No hay documentos registrados.</p> : (
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {items.map((d) => {
            const status = effectiveStatus(d, today);
            return (
              <li key={d.id} className="space-y-1 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><strong>{documentType[d.doc_type]}</strong>{d.expires_on ? ` · vence ${formatDate(d.expires_on)}` : ""}</span>
                  <span className="flex items-center gap-3">
                    <Badge tone={statusTone[status]}>{documentStatus[status]}</Badge>
                    {d.storage_path
                      ? <a className="text-brand-600 underline" href={`/panel/documentacion/archivo/${d.id}`} target="_blank" rel="noopener">Ver archivo</a>
                      : <span className="text-slate-400">Sin archivo</span>}
                  </span>
                </div>
                {d.notes && <p className="text-slate-500">{d.notes}</p>}
                {isAdmin && (
                  <details>
                    <summary className="cursor-pointer text-xs text-brand-600">Editar</summary>
                    <ActionForm action={updateDocument} className="mt-2 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="id" value={d.id} />
                      <Select name="status" label="Estado" value={d.status} options={documentStatus} unique />
                      <Field unique name="expires_on" label="Vencimiento" type="date" value={d.expires_on} />
                      <div><SubmitButton className="btn-ghost">Guardar estado</SubmitButton></div>
                    </ActionForm>
                    <ActionForm action={deleteDocument} className="mt-3 flex flex-wrap items-center gap-3">
                      <input type="hidden" name="id" value={d.id} />
                      <label className="flex items-center gap-2"><input type="checkbox" name="confirm" /> Confirmo</label>
                      <SubmitButton className="btn-ghost !text-red-700">Eliminar documento</SubmitButton>
                    </ActionForm>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {isAdmin && <DocumentUpload passengerId={passengerId} />}
    </section>
  );
}
