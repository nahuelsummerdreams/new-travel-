import Link from "next/link";
import { CalendarDays, Ticket, UserPlus, Wallet, Zap, Banknote } from "lucide-react";

/** Lo que más se hace, en botones grandes. */
export function QuickActions({ isAdmin }: { isAdmin: boolean }) {
  const actions = [
    { href: "/panel/pasajeros/nuevo", label: "Nuevo pasajero", Icon: UserPlus, main: true },
    { href: "/panel/reservas/nueva", label: "Nueva reserva", Icon: Ticket },
    { href: "/panel/consulta", label: "Responder consulta", Icon: Zap },
    isAdmin ? { href: "/panel/caja", label: "Abrir la caja", Icon: Wallet } : { href: "/panel/mi-caja", label: "Cierre del día", Icon: Banknote },
    { href: "/panel/cronograma", label: "Viajes del mes", Icon: CalendarDays },
  ];
  return (
    <nav data-tour="nuevo" aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {actions.map(({ href, label, Icon, main }, i) => (
        <Link key={href} href={href} style={{ animationDelay: `${i * 70}ms` }}
          className={`pop group flex items-center gap-3 rounded-2xl p-3 text-sm font-bold shadow-sm transition hover:-translate-y-1 hover:shadow-lg active:scale-95 ${main ? "bg-brand-900 text-white max-sm:col-span-2" : "border border-slate-200 bg-white"}`}>
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl transition group-hover:rotate-6 ${main ? "bg-accent text-brand-900" : "bg-brand-100 text-brand-900"}`}><Icon size={20} aria-hidden /></span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
