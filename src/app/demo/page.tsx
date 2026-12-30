import type { Metadata } from "next";
import Image from "next/image";
import { BriefcaseBusiness, Headset } from "lucide-react";
import { DeveloperCredit } from "@/components/developer-credit";
import { enterDemo } from "./actions";

export const metadata: Metadata = { title: "Demo", robots: { index: false, follow: false } };

const doors = [
  { id: "socio", name: "Ver como socio", hint: "Ventas, caja, reportes y cronograma", Icon: BriefcaseBusiness },
  { id: "recepcion", name: "Ver como recepcionista", hint: "Consultas, pasajeros y cobros", Icon: Headset },
];

export default async function Demo({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-brand-900 p-5">
      <Image src="/fotos/lancha.jpg" alt="" fill priority sizes="100vw" className="kenburns object-cover" />
      <div aria-hidden className="absolute inset-0 bg-brand-900/70" />
      <div className="slide-in relative w-full max-w-md rounded-3xl bg-canvas p-6 text-center shadow-2xl sm:p-8">
        <Image src="/logo.png" alt="New Travel" width={88} height={88} priority className="mx-auto" />
        <p className="mt-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold tracking-[0.3em] text-brand-900 uppercase">Demo</p>
        <h1 className="mt-3 text-3xl leading-tight font-bold tracking-tight">Recorré el sistema</h1>
        <p className="mt-2 text-sm text-slate-500">Sin contraseña. Todos los pasajeros, importes y viajes son inventados.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">La demo no está disponible en este momento.</p>}
        <div className="mt-6 grid gap-3">
          {doors.map(({ id, name, hint, Icon }) => (
            <form key={id} action={enterDemo}>
              <input type="hidden" name="rol" value={id} />
              <button className="group flex w-full items-center gap-4 rounded-2xl bg-brand-900 p-4 text-left text-white shadow-lg transition hover:-translate-y-0.5 active:scale-[0.98]">
                <Icon size={26} className="shrink-0 text-accent transition-transform group-hover:scale-110" />
                <span><span className="block font-bold">{name}</span><span className="block text-xs text-brand-100">{hint}</span></span>
              </button>
            </form>
          ))}
        </div>
        <DeveloperCredit onLight className="mt-6 justify-center text-slate-600" />
      </div>
    </main>
  );
}
