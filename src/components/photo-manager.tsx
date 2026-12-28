"use client";

import { useState, useTransition } from "react";
import { attachPhoto, changePhoto, preparePhoto } from "@/app/panel/paquetes/photo-actions";
import { ActionForm } from "@/components/form";
import { photoUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/browser";

/** Reduce a 1920 px y convierte a WebP en el navegador: la web carga rápido y no se publican datos EXIF. */
async function optimize(file: File) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/webp", 0.82));
}

export function PhotoManager({ packageId, paths }: { packageId: string; paths: string[] }) {
  const [message, setMessage] = useState<{ error?: string; ok?: string } | null>(null);
  const [busy, start] = useTransition();

  const upload = (file: File) => start(async () => {
    try {
      const blob = await optimize(file);
      const target = await preparePhoto(packageId);
      if ("error" in target) return setMessage(target);
      const { error } = await createClient().storage.from("package-photos").uploadToSignedUrl(target.path, target.token, blob, { contentType: "image/webp" });
      if (error) return setMessage({ error: "No se pudo subir la foto." });
      setMessage(await attachPhoto(packageId, target.path));
    } catch {
      setMessage({ error: "No pudimos leer la imagen. Probá con un JPG o PNG." });
    }
  });

  return (
    <section className="card" aria-label="Fotos">
      <h2 className="font-semibold">Fotos</h2>
      <p className="text-sm text-slate-500">La primera es la portada. Usá solo fotos propias o con permiso de uso.</p>
      {paths.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {paths.map((path, i) => (
            <li key={path} className="space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(path)} alt={`Foto ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" />
              <ActionForm action={changePhoto} className="flex justify-between gap-2 text-xs">
                <input type="hidden" name="id" value={packageId} /><input type="hidden" name="path" value={path} />
                {i > 0 ? <button name="action" value="cover" className="text-brand-600 underline">Hacer portada</button> : <span className="font-semibold">Portada</span>}
                <button name="action" value="remove" className="text-red-700 underline">Quitar</button>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
      <label className="btn-ghost mt-3 cursor-pointer">
        {busy ? "Subiendo…" : "Agregar foto"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
          onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) upload(file); }} />
      </label>
      {message?.error && <p role="alert" className="mt-2 text-sm text-red-700">{message.error}</p>}
      {message?.ok && <p role="status" className="mt-2 text-sm text-brand-600">{message.ok}</p>}
    </section>
  );
}
