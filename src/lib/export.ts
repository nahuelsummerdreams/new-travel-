import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import writeXlsxFile from "write-excel-file/node";

type Table = { headers: string[]; widths: number[]; body: string[][] };

export async function toXlsx(title: string, subtitle: string, t: Table, portrait = false): Promise<Buffer> {
  // Todo va como texto: se conservan ceros en DNI y ningún dato se interpreta como fórmula.
  const text = (value: string, bold = false) => ({ value, type: String, ...(bold ? { fontWeight: "bold" as const } : {}) });
  const data = [[text(title, true)], [text(subtitle)], [], t.headers.map((h) => text(h, true)), ...t.body.map((row) => row.map((v) => text(v)))];
  return writeXlsxFile(data, { columns: t.widths.map((width) => ({ width })), orientation: portrait ? undefined : "landscape", sheet: "Pasajeros" }).toBuffer();
}

/** Helvetica estándar solo admite WinAnsi: lo que no entra se simplifica para no romper el PDF. */
function safe(font: PDFFont, value: string) {
  return [...value.replace(/\s+/g, " ")].map((ch) => {
    for (const candidate of [ch, ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "")]) {
      try { font.encodeText(candidate); return candidate; } catch { /* probar la siguiente */ }
    }
    return "?";
  }).join("");
}

export async function toPdf(title: string, subtitle: string, t: Table, portrait = false): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  // La lista corta va en hoja vertical, con letra más grande para leer en mano.
  const size = portrait ? 10 : 8, margin = 32, lineHeight = portrait ? 20 : 16;
  const [width, height] = portrait ? [595.28, 841.89] : [841.89, 595.28]; // A4
  const total = t.widths.reduce((a, b) => a + b, 0);
  const widths = t.widths.map((w) => (w / total) * (width - margin * 2));
  let page = pdf.addPage([width, height]);
  let y = height - margin;

  const fit = (value: string, f: PDFFont, max: number) => {
    let out = safe(f, value);
    if (f.widthOfTextAtSize(out, size) <= max) return out;
    while (out && f.widthOfTextAtSize(`${out}…`, size) > max) out = out.slice(0, -1);
    return `${out}…`;
  };
  const row = (cells: string[], f: PDFFont) => {
    let x = margin;
    cells.forEach((cell, i) => { page.drawText(fit(cell, f, widths[i] - 6), { x, y, size, font: f }); x += widths[i]; });
    page.drawLine({ start: { x: margin, y: y - 5 }, end: { x: width - margin, y: y - 5 }, thickness: 0.4, color: rgb(0.8, 0.8, 0.8) });
    y -= lineHeight;
  };
  const heading = () => {
    page.drawText(safe(bold, title), { x: margin, y, size: 14, font: bold, color: rgb(0.03, 0.19, 0.04) });
    y -= 15;
    page.drawText(safe(font, subtitle), { x: margin, y, size: 9, font });
    y -= 22;
    row(t.headers, bold);
  };

  heading();
  for (const cells of t.body) {
    if (y < margin + 20) { page = pdf.addPage([width, height]); y = height - margin; heading(); }
    row(cells, font);
  }
  pdf.getPages().forEach((p, i, all) => p.drawText(`Página ${i + 1} de ${all.length}`, { x: width - margin - 60, y: 18, size: 7, font }));
  return pdf.save();
}

/** CSV para Excel en español (separador ";" y BOM). Las celdas que Excel leería como fórmula se neutralizan. */
export function toCsv(t: Pick<Table, "headers" | "body">): Buffer {
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) && !/^-?[\d.,$ ]+$/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return Buffer.from(`\uFEFF${[t.headers, ...t.body].map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`, "utf8");
}
