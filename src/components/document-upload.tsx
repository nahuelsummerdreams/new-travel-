"use client";

import { useRef } from "react";
import { prepareUpload, saveDocument } from "@/app/panel/documentacion/actions";
import { Field, Select } from "@/components/fields";
import { ActionForm, SubmitButton, type FormState } from "@/components/form";
import { allowedFiles, documentStatus, documentType, MAX_FILE } from "@/lib/documents";
import { createClient } from "@/lib/supabase/browser";

export function DocumentUpload({ passengerId }: { passengerId: string }) {
  const fileInput = useRef<HTMLInputElement>(null);

  async function submit(state: FormState, data: FormData): Promise<FormState> {
    data.set("storage_path", "");
    const file = fileInput.current?.files?.[0];
    try {
      if (file) {
        if (!(file.type in allowedFiles)) return { error: "Formato no admitido. Usá JPG, PNG, WebP o PDF." };
        if (file.size > MAX_FILE) return { error: "El archivo supera los 10 MB." };
        const target = await prepareUpload(passengerId, file.type);
        if ("error" in target) return target;
        const { error } = await createClient().storage.from("passenger-documents")
          .uploadToSignedUrl(target.path, target.token, file, { contentType: file.type });
        if (error) return { error: "No se pudo subir el archivo. Probá de nuevo." };
        data.set("storage_path", target.path);
      }
      return await saveDocument(state, data);
    } catch {
      return { error: "No se pudo completar la carga. Revisá la conexión." };
    }
  }

  return (
    <ActionForm action={submit} className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
      <input type="hidden" name="passenger_id" value={passengerId} />
      <Select name="doc_type" label="Tipo de documento" value="dni" options={documentType} unique />
      <Select name="status" label="Situación" value="complete" options={documentStatus} unique />
      <Field unique name="expires_on" label="Vencimiento" type="date" />
      <label className="block"><span className="label">Archivo (opcional, hasta 10 MB)</span>
        <input ref={fileInput} className="input" type="file" accept={Object.keys(allowedFiles).join(",")} /></label>
      <Field unique name="notes" label="Observaciones" wide />
      <div className="col-span-full"><SubmitButton className="btn">Agregar documento</SubmitButton></div>
    </ActionForm>
  );
}
