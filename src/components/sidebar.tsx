"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Home, Plus, Bell, Wallet, Menu, X, Bus, CalendarDays, History, Contact, FileCheck, Globe, LayoutDashboard, Package, Ticket, UserCircle, Users, type LucideIcon, Banknote, UserPlus, Zap } from "lucide-react";
import type { NavItem } from "@/lib/roles";

const icons: Record<string, LucideIcon> = {
  "/panel": LayoutDashboard,
  "/panel/pasajeros": Contact,
  "/panel/paquetes": Package,
  "/panel/salidas": Bus,
  "/panel/reservas": Ticket,
  "/panel/cronograma": CalendarDays,
  "/panel/consulta": Zap,
  "/panel/interesados": UserPlus,
  "/panel/mi-caja": Banknote,
  "/panel/documentacion": FileCheck,
  "/panel/reportes": BarChart3,
  "/panel/auditoria": History,
  "/panel/web": Globe,
  "/panel/alertas": Bell,
  "/panel/caja": Wallet,
  "/panel/usuarios": Users,
  "/panel/cuenta": UserCircle,
};

export function Sidebar({ items, userName, roleName, signOut }: { items: NavItem[]; userName: string; roleName: string; signOut: () => Promise<void> }) {
  const path = usePathname();
  // El menú móvil se cierra solo al cambiar de pantalla: se guarda en qué ruta se abrió.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const isActive = (href: string) => (href === "/panel" ? path === href : path.startsWith(href));
  const groups = [undefined, "Vender", "Viajes", "Dirección"] as const;

  const link = ({ href, label }: NavItem, mobile: boolean) => {
    const Icon = icons[href];
    const active = isActive(href);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpenOn(null)}
        className={mobile
          ? `flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-center text-xs font-semibold active:scale-95 ${active ? "bg-brand-500 text-white" : "bg-white/10 text-brand-100"}`
          : `flex shrink-0 items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition ${active ? "bg-brand-500 text-white shadow" : "text-brand-100 hover:bg-white/10"}`}>
        {Icon && <Icon size={mobile ? 22 : 17} aria-hidden />} {label}
      </Link>
    );
  };
  const grouped = (mobile: boolean) => groups.map((g) => {
    const list = items.filter((i) => i.group === g);
    return list.length === 0 ? null : (
      <div key={g ?? "inicio"} className={mobile ? "" : "space-y-0.5"}>
        {g && <p className={`px-3 text-[11px] font-bold tracking-widest text-accent uppercase ${mobile ? "mb-2" : "pt-3 pb-1"}`}>{g}</p>}
        <div className={mobile ? "grid grid-cols-3 gap-2" : "space-y-0.5"}>{list.map((i) => link(i, mobile))}</div>
      </div>
    );
  });
  const tab = (href: string, label: string, Icon: LucideIcon) => (
    <Link href={href} aria-current={isActive(href) ? "page" : undefined} onClick={() => setOpenOn(null)}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive(href) && !open ? "text-brand-600" : "text-slate-500"}`}>
      <Icon size={22} aria-hidden />{label}
    </Link>
  );

  return (
    <>
      <nav id="menu-principal" data-tour="menu" aria-label="Principal" className="hidden min-h-0 overflow-y-auto lg:block">{grouped(false)}</nav>

      {open && (
        <div className="pop fixed inset-x-0 top-0 bottom-16 z-[45] space-y-4 overflow-y-auto bg-brand-900 p-4 text-white lg:hidden">
          <p className="text-lg font-bold">{userName}<span className="block text-sm font-normal text-brand-100">{roleName}</span></p>
          <nav aria-label="Todas las secciones" className="space-y-4">{grouped(true)}</nav>
          <form action={signOut}><button className="w-full rounded-2xl border border-white/30 py-3 text-sm font-semibold">Cerrar sesión</button></form>
        </div>
      )}

      {/* En el celular lo que más se usa queda al alcance del pulgar. */}
      <div data-tour="menu" className="fixed inset-x-0 bottom-0 z-[46] grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] text-slate-800 shadow-[0_-4px_16px_rgba(0,0,0,.08)] lg:hidden print:hidden">
        {tab("/panel", "Inicio", Home)}
        {tab("/panel/consulta", "Consulta", Zap)}
        <Link href="/panel/pasajeros/nuevo" aria-label="Cargar pasajero" onClick={() => setOpenOn(null)} className="flex justify-center">
          <span className="-mt-5 grid size-14 place-items-center rounded-full bg-accent text-brand-900 shadow-lg ring-4 ring-canvas active:scale-95"><Plus size={28} aria-hidden /></span>
        </Link>
        {tab("/panel/cronograma", "Cronograma", CalendarDays)}
        <button type="button" aria-expanded={open} aria-controls="menu-principal" onClick={() => setOpenOn(open ? null : path)}
          className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${open ? "text-brand-600" : "text-slate-500"}`}>
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}Menú
        </button>
      </div>
    </>
  );
}
