"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Bus, CalendarDays, History, Contact, FileCheck, Globe, LayoutDashboard, Package, Ticket, UserCircle, Users, type LucideIcon } from "lucide-react";
import type { NavItem } from "@/lib/roles";

const icons: Record<string, LucideIcon> = {
  "/panel": LayoutDashboard,
  "/panel/pasajeros": Contact,
  "/panel/paquetes": Package,
  "/panel/salidas": Bus,
  "/panel/reservas": Ticket,
  "/panel/calendario": CalendarDays,
  "/panel/documentacion": FileCheck,
  "/panel/reportes": BarChart3,
  "/panel/auditoria": History,
  "/panel/web": Globe,
  "/panel/usuarios": Users,
  "/panel/cuenta": UserCircle,
};

export function Sidebar({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label }) => {
        const Icon = icons[href];
        const active = href === "/panel" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-white/15 text-white shadow-[inset_3px_0_0_var(--color-accent)]" : "text-brand-100 hover:bg-white/10"}`}>
            {Icon && <Icon size={18} aria-hidden />} {label}
          </Link>
        );
      })}
    </nav>
  );
}
