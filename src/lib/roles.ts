export type Role = "admin" | "receptionist";

export const roleLabel: Record<Role, string> = { admin: "Socio", receptionist: "Recepción" };

export type NavGroup = "Vender" | "Viajes" | "Dirección";
export type NavItem = { href: string; label: string; adminOnly?: boolean; group?: NavGroup };

// Se agrega una entrada solo cuando el módulo funciona: sin enlaces muertos.
export const navigation: NavItem[] = [
  { href: "/panel", label: "Dashboard" },
  { href: "/panel/alertas", label: "Alertas" },
  { href: "/panel/consulta", label: "Consulta rápida", group: "Vender" },
  { href: "/panel/interesados", label: "Interesados", group: "Vender" },
  { href: "/panel/mi-caja", label: "Mi caja", group: "Vender" },
  { href: "/panel/pasajeros", label: "Pasajeros", group: "Vender" },
  { href: "/panel/paquetes", label: "Paquetes", group: "Viajes" },
  { href: "/panel/salidas", label: "Salidas", group: "Viajes" },
  { href: "/panel/reservas", label: "Reservas", group: "Vender" },
  { href: "/panel/caja", label: "Caja", adminOnly: true, group: "Dirección" },
  { href: "/panel/cronograma", label: "Cronograma", group: "Viajes" },
  { href: "/panel/documentacion", label: "Documentación", group: "Viajes" },
  { href: "/panel/reportes", label: "Reportes", adminOnly: true, group: "Dirección" },
  { href: "/panel/auditoria", label: "Auditoría", adminOnly: true, group: "Dirección" },
  { href: "/panel/web", label: "Sitio web", adminOnly: true, group: "Dirección" },
  { href: "/panel/usuarios", label: "Usuarios", adminOnly: true, group: "Dirección" },
  { href: "/panel/cuenta", label: "Mi cuenta" },
];

export const navigationFor = (role: Role) => navigation.filter((i) => !i.adminOnly || role === "admin");
