import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

const dark = rgb(0.04, 0.2, 0.09), neon = rgb(0.22, 1, 0.08), grey = rgb(0.4, 0.45, 0.42), line = rgb(0.82, 0.85, 0.83), soft = rgb(0.95, 0.97, 0.95), white = rgb(1, 1, 1);

/** Las fuentes estándar solo admiten WinAnsi: lo que no entra se simplifica para no romper el PDF. */
function safe(font: PDFFont, value: string) {
  return [...value.replace(/\s+/g, " ")].map((ch) => {
    for (const candidate of [ch, ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "")]) {
      try { font.encodeText(candidate); return candidate; } catch { /* probar la siguiente */ }
    }
    return "?";
  }).join("");
}

async function start() {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "logo.png")));
  const text = (page: PDFPage, value: string, x: number, y: number, size: number, f: PDFFont = font, color = dark, max = Infinity) => {
    let out = safe(f, value);
    if (f.widthOfTextAtSize(out, size) > max) {
      while (out && f.widthOfTextAtSize(`${out}…`, size) > max) out = out.slice(0, -1);
      out = `${out}…`;
    }
    page.drawText(out, { x, y, size, font: f, color });
  };
  const right = (page: PDFPage, value: string, x: number, y: number, size: number, f: PDFFont = font, color = dark) =>
    text(page, value, x - f.widthOfTextAtSize(safe(f, value), size), y, size, f, color);
  /** Franja superior con el logo. Devuelve la altura donde sigue el contenido. */
  const header = (page: PDFPage, kicker: string, title: string, detail: string) => {
    const { width, height } = page.getSize(), band = 96;
    page.drawRectangle({ x: 0, y: height - band, width, height: band, color: dark });
    page.drawRectangle({ x: 0, y: height - band - 4, width, height: 4, color: neon });
    page.drawCircle({ x: 68, y: height - band / 2, size: 34, color: white });
    page.drawImage(logo, { x: 38, y: height - band / 2 - 30, width: 60, height: 60 });
    text(page, kicker.toUpperCase(), 118, height - 34, 8.5, bold, neon);
    text(page, title, 118, height - 57, 18, bold, white, width - 150);
    text(page, detail, 118, height - 76, 9.5, font, white, width - 150);
    return height - band - 34;
  };
  return { pdf, font, bold, text, right, header };
}

export type PassengerSheet = { trip: string; date: string; hotel: string | null; stamp: string; people: { last: string; first: string; dni: string; birth: string }[] };

/** Planilla para el embarque: el coordinador marca quién subió. */
export async function passengerSheet(data: PassengerSheet): Promise<Uint8Array> {
  const { pdf, font, bold, text, right, header } = await start();
  const [width, height] = [595.28, 841.89], margin = 32, rowHeight = 23;
  // N.º, Apellido, Nombre, DNI, Nacimiento, Subió (Sí / No)
  const x = [margin + 6, margin + 34, margin + 154, margin + 274, margin + 346, margin + 440];
  let page!: PDFPage, y = 0;
  const head = () => {
    page = pdf.addPage([width, height]);
    y = header(page, "New Travel · Lista de pasajeros", data.trip,
      [`Salida ${data.date}`, data.hotel, `${data.people.length} pasajeros`].filter(Boolean).join("  ·  "));
    page.drawRectangle({ x: margin, y: y - 7, width: width - margin * 2, height: 22, color: soft });
    ["N.º", "Apellido", "Nombre", "DNI", "Nacimiento", "¿Subió?"].forEach((h, i) => text(page, h, x[i], y, 8.5, bold));
    y -= rowHeight + 3;
  };
  const box = (bx: number, label: string) => {
    page.drawRectangle({ x: bx, y: y - 3, width: 13, height: 13, borderColor: dark, borderWidth: 1, color: white });
    text(page, label, bx + 17, y, 8.5, font, grey);
  };
  head();
  data.people.forEach((p, i) => {
    if (y < 70) head();
    if (i % 2) page.drawRectangle({ x: margin, y: y - 8, width: width - margin * 2, height: rowHeight, color: soft });
    text(page, String(i + 1), x[0], y, 9.5, font, grey);
    text(page, p.last, x[1], y, 10.5, bold, dark, 114);
    text(page, p.first, x[2], y, 10.5, font, dark, 114);
    text(page, p.dni, x[3], y, 10, font, dark, 66);
    text(page, p.birth, x[4], y, 10);
    box(x[5], "Sí");
    box(x[5] + 42, "No");
    page.drawLine({ start: { x: margin, y: y - 8 }, end: { x: width - margin, y: y - 8 }, thickness: 0.5, color: line });
    y -= rowHeight;
  });
  if (y < 130) head();
  y -= 24;
  text(page, `Subieron: ________  de  ${data.people.length}`, margin, y, 11, bold);
  text(page, "Hora de salida: ____________", margin + 240, y, 11);
  y -= 34;
  text(page, "Coordinador/a: _______________________", margin, y, 11);
  text(page, "Firma: _______________________", margin + 290, y, 11);
  pdf.getPages().forEach((p, i, all) => {
    text(p, data.stamp, margin, 24, 7.5, font, grey);
    right(p, `Página ${i + 1} de ${all.length}`, width - margin, 24, 7.5, font, grey);
  });
  return pdf.save();
}

export type ReceiptSheet = { number: string; date: string; amount: string; voided: boolean; rows: [string, string][]; balance: string; passengers: string[] };

/** Recibo para mandarle al cliente (A5 vertical: se lee bien en el celular). */
export async function receiptSheet(data: ReceiptSheet): Promise<Uint8Array> {
  const { pdf, font, bold, text, right, header } = await start();
  const [width, height] = [419.53, 595.28], margin = 28;
  const page = pdf.addPage([width, height]);
  let y = header(page, "New Travel · Recibo", `N.º ${data.number}`, data.date);
  text(page, "Recibimos", margin, y, 9, font, grey);
  y -= 30;
  text(page, data.amount, margin, y, 30, bold);
  y -= 22;
  for (const [key, value] of data.rows) {
    text(page, key, margin, y, 9, font, grey);
    text(page, value, margin + 100, y, 9.5, font, dark, width - margin * 2 - 100);
    page.drawLine({ start: { x: margin, y: y - 7 }, end: { x: width - margin, y: y - 7 }, thickness: 0.5, color: line });
    y -= 22;
  }
  y -= 24;
  page.drawRectangle({ x: margin, y: y - 14, width: width - margin * 2, height: 40, color: dark });
  text(page, "SALDO PENDIENTE", margin + 12, y, 10, bold, neon);
  right(page, data.balance, width - margin - 12, y - 2, 17, bold, white);
  y -= 40;
  if (data.passengers.length > 1) {
    text(page, `Pasajeros (${data.passengers.length})`, margin, y, 9, bold);
    y -= 13;
    const shown = data.passengers.slice(0, 8);
    for (const name of shown) { text(page, name, margin, y, 8.5, font, grey, width - margin * 2); y -= 11; }
    if (data.passengers.length > shown.length) text(page, `y ${data.passengers.length - shown.length} más`, margin, y, 8.5, font, grey);
  }
  text(page, "Arieta 3454, Oficina 6 - San Justo", margin, 38, 8.5, font, grey);
  text(page, "Documento interno de New Travel. No válido como factura.", margin, 25, 8, font, grey);
  if (data.voided) text(page, "ANULADO", 70, 260, 64, bold, rgb(0.8, 0.1, 0.1));
  return pdf.save();
}
