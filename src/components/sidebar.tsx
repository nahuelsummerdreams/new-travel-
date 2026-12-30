"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Bell, Wallet, Menu, X, Bus, CalendarDays, History, Contact, FileCheck, Globe, LayoutDashboard, Package, Ticket, UserCircle, Users, type LucideIcon, Banknote, UserPlus, Zap } from "lucide-react";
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

export function Sidebar({ items }: { items: NavItem[] }) {
  const path = usePathname();
  // El menú móvil se cierra solo al cambiar de pantalla: se guarda en qué ruta se abrió.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  return (
    <>
    <button type="button" className="flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm font-medium lg:hidden"
      aria-expanded={open} aria-controls="menu-principal" onClick={() => setOpenOn(open ? null : path)}>
      {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />} Menú
    </button>
    <nav id="menu-principal" aria-label="Principal" className={`${open ? "grid grid-cols-2" : "hidden"} gap-1 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto`}>
      {items.map(({ href, label }) => {
        const Icon = icons[href];
        const active = href === "/panel" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-brand-500 text-white shadow" : "text-brand-100 hover:bg-white/10"}`}>
            {Icon && <Icon size={18} aria-hidden />} {label}
          </Link>
        );
      })}
    </nav>
    </>
  );
}
