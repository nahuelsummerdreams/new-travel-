import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth";
import { toCsv, toPdf, toXlsx } from "@/lib/export";
import { formatDate, formatDateTime } from "@/lib/format";
import { adminOnlyFormats, formats, sortRows, table, type Format, type ListRow } from "@/lib/listing";
import { loadListing } from "@/lib/listing-data";
import { passengerSheet } from "@/lib/pdf-docs";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const id = z.guid().safeParse((await params).id);
  const search = request.nextUrl.searchParams;
  const format = search.get("formato") as Format;
  const type = search.get("tipo");
  const version = Number(search.get("version") ?? 0);
  if (!id.success || !(format in formats) || (type !== "xlsx" && type !== "pdf" && type !== "csv")) return new NextResponse("Pedido inválido", { status: 400 });
  if (adminOnlyFormats.includes(format) && profile.role !== "admin") return new NextResponse("No autorizado", { status: 403 });

  const live = await loadListing(id.data, format === "financiero");
  if (!live) return new NextResponse("No encontrado", { status: 404 });
  let rows: ListRow[] = live.rows;
  let stamp = `Generado el ${formatDateTime(new Date().toISOString())}`;
  if (version) {
    if (format === "financiero") return new NextResponse("Las versiones definitivas no incluyen dinero", { status: 400 });
    const supabase = await createClient();
    const { data } = await supabase.from("passenger_list_versions").select("snapshot, created_at")
      .eq("trip_id", id.data).eq("version", version).maybeSingle();
    if (!data) return new NextResponse("No encontrado", { status: 404 });
    rows = data.snapshot as ListRow[];
    stamp = `Versión definitiva ${version} del ${formatDateTime(data.created_at)}`;
  }

  const title = `${formats[format]} · ${live.trip.name}`;
  const subtitle = `New Travel · Salida ${formatDate(live.trip.departure_date)} · ${rows.length} pasajeros · ${stamp}`;
  const data = table(rows, format);
  // La lista del grupo en PDF es la planilla de embarque: logo y casillero para el coordinador.
  const bytes = format === "pasajeros" && type === "pdf" ? await passengerSheet({
    trip: live.trip.name, date: formatDate(live.trip.departure_date), hotel: rows[0]?.hotel ?? null, stamp,
    people: sortRows(rows, format).map((r) => ({ last: r.last_name, first: r.first_name, dni: r.dni, birth: r.birth_date ? r.birth_date.split("-").reverse().join("/") : "" })),
  }) : type === "csv" ? toCsv(data) : type === "xlsx" ? await toXlsx(title, subtitle, data, format === "pasajeros") : await toPdf(title, subtitle, data, format === "pasajeros");
  const slug = live.trip.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": type === "csv" ? "text/csv; charset=utf-8" : type === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${format}-${slug}-${live.trip.departure_date}${version ? `-v${version}` : ""}.${type}"`,
      "Cache-Control": "no-store",
    },
  });
}
