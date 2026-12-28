import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Entrega el archivo con un enlace firmado de 60 segundos; RLS decide si el usuario puede verlo. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new NextResponse("No encontrado", { status: 404 });
  const supabase = await createClient();
  const { data: doc } = await supabase.from("passenger_documents").select("storage_path").eq("id", id.data).maybeSingle();
  if (!doc?.storage_path) return new NextResponse("No encontrado", { status: 404 });
  const { data, error } = await supabase.storage.from("passenger-documents").createSignedUrl(doc.storage_path, 60);
  if (error) return new NextResponse("No se pudo abrir el archivo", { status: 502 });
  const response = NextResponse.redirect(data.signedUrl);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
