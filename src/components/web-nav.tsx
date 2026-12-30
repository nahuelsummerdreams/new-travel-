"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const links = [["/", "Inicio"], ["/destinos", "Destinos"], ["/paquetes", "Paquetes"], ["/salidas", "Próximas salidas"], ["/ofertas", "Ofertas"], ["/nosotros", "Nosotros"], ["/contacto", "Contacto"]];

/** En celular las secciones se abren con un botón; en computadora van en línea. */
export function WebNav() {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls="menu-sitio" onClick={() => setOpenOn(open ? null : path)}
        className="flex items-center gap-2 rounded-full bg-brand-900 px-4 py-2 text-sm font-bold text-white active:scale-95 md:hidden">
        {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />} Menú
      </button>
      <nav id="menu-sitio" aria-label="Sitio" className={`${open ? "pop grid w-full gap-1 pb-3" : "hidden"} text-sm font-medium whitespace-nowrap md:flex md:w-auto md:gap-4 md:pb-0`}>
        {links.map(([href, label]) => {
          const active = path === href;
          return (
            <Link key={href} href={href} onClick={() => setOpenOn(null)} aria-current={active ? "page" : undefined}
              className={`rounded-xl px-3 py-3 md:rounded-none md:px-0 md:py-1 ${active ? "bg-brand-100 text-brand-900 md:border-b-2 md:border-brand-600 md:bg-transparent" : "text-slate-700 hover:text-brand-600"}`}>{label}</Link>
          );
        })}
      </nav>
    </>
  );
}
