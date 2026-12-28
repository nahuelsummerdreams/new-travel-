import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, SubmitButton } from "@/components/form";
import { ListingTable } from "@/components/listing-table";
import { PrintButton } from "@/components/print-button";
import { requireProfile } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/format";
import { adminOnlyFormats, fingerprint, formats, table, type Format, type ListRow } from "@/lib/listing";
import { loadListing } from "@/lib/listing-data";
import { createClient } from "@/lib/supabase/server";
import { createVersion } from "./actions";

export const metadata: Metadata = { title: "Listado de pasajeros" };

export default async function Listing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ formato?: string }> }) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const allowed = (Object.keys(formats) as Format[]).filter((f) => isAdmin || !adminOnlyFormats.includes(f));
  const requested = (await searchParams).formato as Format;
  const format = allowed.includes(requested) ? requested : "general";
  const listing = await loadListing(id.data, format === "financiero");
  if (!listing) notFound();
  const supabase = await createClient();
  const versions = await supabase.from("passenger_list_versions").select("version, snapshot, created_at")
    .eq("trip_id", id.data).order("version", { ascending: false });
  if (versions.error) throw new Error("No se pudieron leer las versiones.");
  const latest = versions.data[0];
  const changed = latest && fingerprint(latest.snapshot as ListRow[]) !== fingerprint(listing.rows);
  const data = table(listing.rows, format);
  const download = (type: string, f: Format = format, version?: number) =>
    `/panel/salidas/${id.data}/listado/exportar?formato=${f}&tipo=${type}${version ? `&version=${version}` : ""}`;

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <Link className="text-sm text-brand-600 hover:underline print:hidden" href={`/panel/salidas/${id.data}`}>← {listing.trip.name}</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{formats[format]}</h1>
          <p className="text-sm text-slate-500">{listing.trip.name} · {formatDate(listing.trip.departure_date)} · {listing.rows.length} pasajeros</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <a className="btn-ghost" href={download("xlsx")}>Excel</a>
          <a className="btn-ghost" href={download("pdf")}>PDF</a>
          <a className="btn-ghost" href={download("csv")}>CSV</a>
          <PrintButton />
        </div>
      </header>
      <nav aria-label="Formato" className="flex flex-wrap gap-2 print:hidden">
        {allowed.map((f) => (
          <Link key={f} href={`?formato=${f}`} aria-current={f === format ? "page" : undefined} className={f === format ? "btn !py-1.5" : "btn-ghost"}>{formats[f]}</Link>
        ))}
      </nav>
      {listing.rows.length === 0 ? <p className="card text-sm text-slate-600">Esta salida todavía no tiene pasajeros.</p>
        : <ListingTable key={format} headers={data.headers} body={data.body} />}

      <section className="card print:hidden" aria-label="Versiones definitivas">
        <h2 className="font-semibold">Listado definitivo de salida</h2>
        <p className="mt-1 text-sm text-slate-500">Guarda una foto fechada de los pasajeros. No se modifica; si algo cambia, se genera otra versión.</p>
        {changed && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Hay cambios desde la versión {latest.version}.</p>}
        {latest && !changed && <p className="mt-3 text-sm text-brand-600">La versión {latest.version} está al día.</p>}
        {versions.data.length > 0 && (
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {versions.data.map((v) => (
              <li key={v.version} className="flex flex-wrap justify-between gap-2 py-2">
                <span>Versión {v.version} · {formatDateTime(v.created_at)} · {(v.snapshot as unknown[]).length} pasajeros</span>
                <span className="flex gap-3">
                  <a className="text-brand-600 underline" href={download("pdf", "general", v.version)}>PDF</a>
                  <a className="text-brand-600 underline" href={download("xlsx", "general", v.version)}>Excel</a>
                </span>
              </li>
            ))}
          </ul>
        )}
        {isAdmin && (
          <ActionForm action={createVersion} className="mt-3">
            <input type="hidden" name="trip_id" value={id.data} />
            <SubmitButton>Generar listado definitivo de salida</SubmitButton>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
