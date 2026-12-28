import { signOut } from "@/app/login/actions";
import { Sidebar } from "@/components/sidebar";
import { requireProfile } from "@/lib/auth";
import { navigationFor, roleLabel } from "@/lib/roles";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col gap-4 bg-brand-900 p-4 text-white lg:sticky lg:top-0 lg:h-screen">
        <p className="px-3 text-sm font-semibold tracking-[0.25em] uppercase">New Travel</p>
        <Sidebar items={navigationFor(profile.role)} />
        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-3 pt-4 lg:mt-auto lg:block">
          <p className="min-w-0 truncate text-sm font-medium">{profile.full_name}
            <span className="block text-xs font-normal text-brand-100">{roleLabel[profile.role]}</span></p>
          <form action={signOut} className="lg:mt-3">
            <button className="text-sm text-brand-100 underline-offset-4 hover:underline">Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-5 lg:p-8">{children}</main>
    </div>
  );
}
