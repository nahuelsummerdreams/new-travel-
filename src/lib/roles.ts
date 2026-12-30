export type Role = "admin" | "receptionist";

export const roleLabel: Record<Role, string> = { admin: "Socio", receptionist: "Recepción" };

export type NavItem = { href: string; label: string; adminOnly?: boolean };

// Se agrega una entrada solo cuando el módulo funciona: sin enlaces muertos.
export const navigation: NavItem[] = [
  { href: "/panel", label: "Dashboard" },
  { href: "/panel/alertas", label: "Alertas" },
  { href: "/panel/consulta", label: "Consulta rápida" },
  { href: "/panel/interesados", label: "Interesados" },
  { href: "/panel/mi-caja", label: "Mi caja" },
  { href: "/panel/pasajeros", label: "Pasajeros" },
  { href: "/panel/paquetes", label: "Paquetes" },
  { href: "/panel/salidas", label: "Salidas" },
  { href: "/panel/reservas", label: "Reservas" },
  { href: "/panel/caja", label: "Caja", adminOnly: true },
  { href: "/panel/cronograma", label: "Cronograma" },
  { href: "/panel/documentacion", label: "Documentación" },
  { href: "/panel/reportes", label: "Reportes", adminOnly: true },
  { href: "/panel/auditoria", label: "Auditoría", adminOnly: true },
  { href: "/panel/web", label: "Sitio web", adminOnly: true },
  { href: "/panel/usuarios", label: "Usuarios", adminOnly: true },
  { href: "/panel/cuenta", label: "Mi cuenta" },
];

export const navigationFor = (role: Role) => navigation.filter((i) => !i.adminOnly || role === "admin");
