import { Area, Check, Field, Select } from "@/components/fields";
import { packageStatus } from "@/lib/catalog";

export type Package = {
  id: string; name: string; description: string | null; transport: string | null; hotel: string | null; meal_plan: string | null;
  included: string[]; excluded: string[]; duration_days: number | null; reference_price: number | null; currency: "ARS" | "USD";
  terms: string | null; notes: string | null; status: keyof typeof packageStatus; published: boolean; featured: boolean; is_offer: boolean; photo_paths: string[];
  destinations: { name: string };
};

export function PackageFields({ value: p, destinations }: { value?: Package; destinations: string[] }) {
  return (
    <>
      <Field name="name" label="Nombre comercial" value={p?.name} required />
      <Field name="destination" label="Destino" value={p?.destinations.name} list="destinos" required autoComplete="off" />
      <datalist id="destinos">{destinations.map((d) => <option key={d} value={d} />)}</datalist>
      <Area name="description" label="Descripción" value={p?.description} />
      <Field name="transport" label="Transporte" value={p?.transport} />
      <Field name="hotel" label="Hotel" value={p?.hotel} />
      <Field name="meal_plan" label="Régimen de comidas" value={p?.meal_plan} />
      <Field name="duration_days" label="Duración (días)" value={p?.duration_days} type="number" min={1} />
      <Field name="reference_price" label="Precio de referencia" value={p?.reference_price == null ? "" : String(p.reference_price).replace(".", ",")} inputMode="decimal" />
      <Select name="currency" label="Moneda" value={p?.currency ?? "ARS"} options={{ ARS: "Pesos (ARS)", USD: "Dólares (USD)" }} />
      <Area name="included" label="Servicios incluidos (uno por línea)" value={p?.included.join("\n")} />
      <Area name="excluded" label="Servicios no incluidos (uno por línea)" value={p?.excluded.join("\n")} />
      <Area name="terms" label="Condiciones de contratación" value={p?.terms} />
      <Area name="notes" label="Observaciones internas (no se publican)" value={p?.notes} rows={2} />
      <Select name="status" label="Estado" value={p?.status ?? "draft"} options={packageStatus} />
      <div className="flex flex-col justify-end gap-2">
        <Check name="published" label="Publicar en la web" checked={p?.published} />
        <Check name="featured" label="Destacado" checked={p?.featured} />
        <Check name="is_offer" label="Mostrar en Ofertas" checked={p?.is_offer} />
      </div>
    </>
  );
}
