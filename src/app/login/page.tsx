import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DeveloperCredit } from "@/components/developer-credit";
import { PasswordField, RouteMap } from "@/components/login-art";
import { ActionForm, SubmitButton } from "@/components/form";
import { getSession } from "@/lib/auth";
import { signIn, signOut } from "./actions";

export const metadata: Metadata = { title: "Ingresar" };

const doors = { socio: "Panel socio", recepcion: "Panel recepcionista" } as const;

export default async function Login({ searchParams }: { searchParams: Promise<{ panel?: string }> }) {
  const { panel } = await searchParams;
  const door = panel === "socio" || panel === "recepcion" ? panel : null;
  const session = await getSession();
  const blocked = session && !session.profile?.active;
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.2fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-12 text-white lg:flex">
        <Image src="/hero.jpg" alt="" fill priority sizes="55vw" className="object-cover" />
        {/* Velo verde: la foto se ve y el texto conserva contraste. */}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/65 to-brand-900/45" />
        <RouteMap />
        <p className="relative text-sm font-semibold tracking-[0.3em] uppercase">New Travel</p>
        <div className="relative">
          <h1 className="max-w-lg text-4xl leading-tight font-semibold xl:text-5xl">Cada viaje, una experiencia. Cada detalle, bajo control.</h1>
          <p className="mt-4 max-w-sm text-brand-100">Pasajeros, reservas, pagos y operaciones conectados en un solo lugar.</p>
        </div>
        <DeveloperCredit className="relative text-white" />
      </section>
      <section className="relative flex items-center justify-center p-6">
        {/* En celular no hay panel lateral: la foto queda de fondo, detrás de una tarjeta clara. */}
        <div aria-hidden className="absolute inset-0 lg:hidden">
          <Image src="/hero.jpg" alt="" fill sizes="(max-width: 1023px) 100vw, 1px" className="object-cover" />
          <div className="absolute inset-0 bg-brand-900/55" />
        </div>
        <div className="relative w-full max-w-sm max-lg:rounded-3xl max-lg:bg-canvas/95 max-lg:p-6 max-lg:shadow-2xl">
          <Image src="/logo.png" alt="New Travel, nuevas experiencias" width={168} height={168} priority className="mx-auto mb-8 drop-shadow-lg" />
          <h2 className="text-center text-2xl font-semibold">{door ? doors[door] : "Bienvenido nuevamente"}</h2>
          <p className="mt-1 text-center text-sm text-slate-500">{door ? "Ingresá con tu usuario y contraseña" : "Ingresá a tu espacio de gestión"}</p>
          {blocked ? (
            <div className="mt-6 space-y-4">
              <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                La cuenta {session.user.email} no tiene acceso activo. Pedile a un socio que la habilite.
              </p>
              <form action={signOut}><button className="btn-ghost">Cerrar sesión</button></form>
            </div>
          ) : (
            <ActionForm action={signIn} className="mt-6 grid gap-4">
              <div><label className="label" htmlFor="email">Correo</label>
                <input className="input" id="email" name="email" type="email" autoComplete="username" required /></div>
              <PasswordField />
              {door && <input type="hidden" name="panel" value={door} />}
              <SubmitButton>Ingresar</SubmitButton>
              <details className="text-center text-sm text-slate-500"><summary className="cursor-pointer list-none text-brand-600 hover:underline">¿Olvidaste tu contraseña?</summary>
                <p className="mt-2">Pedile a un socio que te la restablezca.</p></details>
            </ActionForm>
          )}
          {!blocked && (
            <nav aria-label="Elegí tu panel" className="mt-6 grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
              {Object.entries(doors).map(([key, name]) => (
                <Link key={key} href={`/login?panel=${key}`} aria-current={door === key ? "page" : undefined}
                  className={`${door === key ? "btn" : "btn-ghost"} !py-2.5 text-center`}>{name}</Link>
              ))}
            </nav>
          )}
          <DeveloperCredit onLight className="mt-8 justify-center text-slate-600 lg:hidden" />
        </div>
      </section>
    </main>
  );
}
