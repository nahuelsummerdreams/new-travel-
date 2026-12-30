import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth";
import { receiptSheet } from "@/lib/pdf-docs";
import { loadReceipt } from "@/lib/receipt-data";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; pago: string }> }) {
  await requireProfile();
  const ids = z.object({ id: z.guid(), pago: z.guid() }).safeParse(await params);
  if (!ids.success) return new NextResponse("Pedido inválido", { status: 400 });
  const receipt = await loadReceipt(ids.data.id, ids.data.pago);
  if (!receipt) return new NextResponse("No encontrado", { status: 404 });
  return new NextResponse(new Uint8Array(await receiptSheet(receipt)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="recibo-${receipt.number}.pdf"`, "Cache-Control": "no-store" },
  });
}
