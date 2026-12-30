"use client";

import { useEffect, useState } from "react";
import { whatsappLink } from "@/lib/site";

/** En el celular comparte el PDF directo a WhatsApp; en la computadora lo descarga y abre el chat. */
export function SendReceipt({ url, fileName, phone, message }: { url: string; fileName: string; phone: string | null; message: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [hint, setHint] = useState("");
  useEffect(() => {
    // Se prepara antes del toque: el teléfono solo deja compartir en el mismo instante del toque.
    fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => setFile(new File([b], fileName, { type: "application/pdf" }))).catch(() => {});
  }, [url, fileName]);
  const send = async () => {
    if (file && navigator.canShare?.({ files: [file] }) && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ files: [file], text: message }); } catch { /* la persona cerró el menú de compartir */ }
      return;
    }
    const link = document.createElement("a");
    link.href = url; link.download = fileName; link.click();
    window.open(whatsappLink(phone ?? "", message), "_blank", "noopener");
    setHint("Se descargó el PDF y se abrió WhatsApp con el mensaje: adjuntá el archivo en el chat.");
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={send}>Enviar recibo por WhatsApp</button>
        <a className="btn-ghost" href={url}>Descargar PDF</a>
      </div>
      {hint && <p role="status" className="text-sm text-slate-600">{hint}</p>}
    </div>
  );
}
