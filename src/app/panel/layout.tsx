import { Bell } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import { Assistant } from "@/components/assistant";
import { DeveloperCredit } from "@/components/developer-credit";
import { Brand } from "@/components/brand";
import { Sidebar } from "@/components/sidebar";
import { Tour } from "@/components/tour";
import { Welcome } from "@/components/welcome";
import { requireProfile } from "@/lib/auth";
import { isDemo } from "@/lib/demo";
import { navigationFor, roleLabel } from "@/lib/roles";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  // Si las alertas no se pueden calcular, el panel sigue funcionando sin el contador.
  const alerts = await (await createClient()).rpc("alerts");
  const demo = await isDemo();
  const pending = Array.isArray(alerts.data) ? alerts.data.length : 0;
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr] print:block">
      <aside className="flex items-center justify-between gap-3 bg-brand-900 px-4 py-3 text-white max-lg:sticky max-lg:top-0 max-lg:z-30 lg:flex-col lg:items-stretch lg:gap-4 lg:p-4 lg:sticky lg:top-0 lg:h-screen print:hidden">
        <Brand />
        <Sidebar items={navigationFor(profile.role)} userName={profile.full_name} roleName={roleLabel[profile.role]} signOut={signOut} />
        <div className="hidden border-t border-white/10 px-3 pt-4 lg:mt-auto lg:block">
          <p className="min-w-0 truncate text-sm font-medium">{profile.full_name}
            <span className="block text-xs font-normal text-brand-100">{roleLabel[profile.role]}</span></p>
          <form action={signOut} className="lg:mt-3">
            <button className="text-sm text-brand-100 underline-offset-4 hover:underline">Cerrar sesión</button>
          </form>
        </div>
        <DeveloperCredit className="hidden px-3 lg:flex" />
      </aside>
      <main className="min-w-0 p-4 pb-32 sm:p-5 sm:pb-32 lg:p-8">
        {demo && <p className="mx-auto mb-4 max-w-6xl rounded-xl bg-accent px-4 py-2 text-center text-sm font-bold text-brand-900 print:hidden">DEMO · Todos los datos son inventados. No cargues pasajeros reales acá.</p>}
        <form data-tour="buscar" action="/panel/buscar" role="search" aria-label="Buscador general" className="mx-auto mb-5 flex max-w-6xl gap-2 print:hidden">
          <input className="input ml-auto min-w-0 !rounded-full sm:max-w-xs" name="q" placeholder="Buscar pasajero, DNI, salida o paquete" aria-label="Buscar en todo el sistema" required />
          <button className="btn-ghost">Buscar</button>
          <Link data-tour="alertas" href="/panel/alertas" className="btn-ghost relative" aria-label={`Alertas: ${pending}`}>
            <Bell size={18} aria-hidden />
            {pending > 0 && <span className="absolute -top-2 -right-2 rounded-full bg-accent px-1.5 text-xs font-bold text-brand-900">{pending > 99 ? "99+" : pending}</span>}
          </Link>
        </form>
        {children}
      </main>
      <Assistant area="panel" isAdmin={profile.role === "admin"} name={profile.full_name.split(" ")[0]} />
      <Tour isAdmin={profile.role === "admin"} />
      <Welcome name={profile.full_name.split(" ")[0]} role={roleLabel[profile.role]} demo={demo} />
    </div>
  );
}
