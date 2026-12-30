import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DeveloperCredit } from "@/components/developer-credit";
import { getSession } from "@/lib/auth";
import { roleLabel } from "@/lib/roles";
import { signOut } from "./actions";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default async function Login({ searchParams }: { searchParams: Promise<{ panel?: string }> }) {
  const { panel } = await searchParams;
  const session = await getSession();
  const profile = session?.profile;
  return (
    <main className="min-h-screen bg-brand-900 lg:grid lg:grid-cols-[1.35fr_1fr] lg:bg-canvas">
      <section className="relative h-[34vh] overflow-hidden text-white lg:h-auto">
        <Image src="/hero.jpg" alt="" fill priority sizes="(max-width: 1023px) 100vw, 58vw" className="kenburns object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/25 to-transparent" />
        <div className="rise absolute inset-x-0 bottom-0 p-6 pb-12 lg:p-14">
          <p className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold tracking-[0.3em] text-brand-900 uppercase">New Travel</p>
          <h1 className="mt-2 text-4xl leading-[1.05] font-bold tracking-tight lg:text-6xl xl:text-7xl">Cada viaje,<br />bajo control.</h1>
          <DeveloperCredit className="mt-10 !hidden text-white lg:!flex" />
        </div>
      </section>

      <section className="slide-in relative -mt-6 flex justify-center rounded-t-3xl bg-canvas px-6 pt-7 pb-10 lg:mt-0 lg:items-center lg:rounded-none">
        <div className="w-full max-w-sm">
          <Image src="/logo.png" alt="New Travel, nuevas experiencias" width={104} height={104} priority className="mx-auto mb-4 drop-shadow-lg" />
          <h2 className="text-center text-2xl font-bold tracking-tight">Entrá a tu panel</h2>

          {profile?.active ? (
            <div className="pop mt-6 space-y-3">
              <Link href="/panel" className="btn w-full !rounded-xl !py-4 !text-base shadow-lg shadow-brand-900/20">Continuar como {profile.full_name}</Link>
              <p className="text-center text-sm text-slate-500">Sesión abierta en este dispositivo · {roleLabel[profile.role]}</p>
              <form action={signOut} className="text-center"><button className="text-sm font-semibold text-brand-600 hover:underline">Usar otra cuenta</button></form>
            </div>
          ) : session ? (
            <div className="mt-6 space-y-4">
              <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                La cuenta {session.user.email} no tiene acceso activo. Pedile a un socio que la habilite.
              </p>
              <form action={signOut}><button className="btn-ghost">Cerrar sesión</button></form>
            </div>
          ) : (
            <LoginForm initial={panel === "socio" || panel === "recepcion" ? panel : null} />
          )}
          <DeveloperCredit onLight className="mt-8 justify-center text-slate-600 lg:hidden" />
        </div>
      </section>
    </main>
  );
}
