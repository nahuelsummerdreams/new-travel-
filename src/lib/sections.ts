import type { Topic } from "@/lib/assistant";

type Section = { path: string; title: string; text: string; how: string; adminOnly?: boolean };

/** Qué es cada sección del panel y qué se hace ahí: lo que explica New Asistente. */
export const sections: Section[] = [
  { path: "/panel", title: "Inicio", text: "El resumen del día: accesos rápidos, números, cronograma y alertas.", how: "Empezá por las alertas y usá los botones grandes para lo que hagas más seguido." },
  { path: "/panel/alertas", title: "Alertas", text: "Todo lo pendiente: saldos, cuotas vencidas, documentos, habitaciones e interesados.", how: "Tocá una alerta y te lleva a la pantalla donde se resuelve." },
  { path: "/panel/consulta", title: "Consulta rápida", text: "Próximas salidas con precio y lugares libres para responder en el momento.", how: "Enviá la información por WhatsApp o anotá al interesado." },
  { path: "/panel/interesados", title: "Interesados", text: "Quien consultó y todavía no compró.", how: "Anotá nombre, teléfono y cuándo volver a escribirle. Al vender, marcalo como Compró." },
  { path: "/panel/mi-caja", title: "Mi caja", text: "Lo que registraste hoy, separado por medio de pago.", how: "Revisalo antes de irte e imprimilo para rendir." },
  { path: "/panel/pasajeros", title: "Pasajeros", text: "La ficha de cada persona, con su historial y documentos.", how: "Buscá antes de cargar. Al cargar podés elegir salida, habitación y acompañantes." },
  { path: "/panel/reservas", title: "Reservas", text: "Cada venta: precio, abonado, saldo y qué falta.", how: "Entrá a una reserva para cobrar, armar cuotas, enviar el recordatorio y ver el comprobante." },
  { path: "/panel/paquetes", title: "Paquetes", text: "Los productos: destino, hotel, servicios y fotos.", how: "Un socio los crea y los activa. Con Publicar se ven en la web." },
  { path: "/panel/salidas", title: "Salidas", text: "Cada paquete en una fecha, con cupo y precio.", how: "Sin salida no se puede inscribir a nadie. Dentro están habitaciones y listados." },
  { path: "/panel/cronograma", title: "Cronograma", text: "El mes completo, con cada salida dibujada en sus días.", how: "Usá las flechas para cambiar de mes y tocá una barra para abrir la salida." },
  { path: "/panel/documentacion", title: "Documentación", text: "Quién tiene los papeles en regla antes de viajar.", how: "Elegí la salida y completá los pendientes desde cada ficha." },
  { path: "/panel/caja", title: "Caja", text: "Ingresos, gastos, devoluciones y saldo de la agencia.", how: "Los pagos entran solos. Cargá gastos y ajustes; nada se borra, se anula.", adminOnly: true },
  { path: "/panel/reportes", title: "Reportes", text: "Ventas, cobros y saldos por período y destino.", how: "Filtrá y descargá en Excel, PDF o CSV.", adminOnly: true },
  { path: "/panel/auditoria", title: "Auditoría", text: "Quién cargó, cambió o anuló cada cosa.", how: "Filtrá por persona, tipo o fecha.", adminOnly: true },
  { path: "/panel/web", title: "Sitio web", text: "El contenido que ven tus pasajeros.", how: "Actualizá textos y WhatsApp; los viajes se publican desde Paquetes y Salidas.", adminOnly: true },
  { path: "/panel/usuarios", title: "Usuarios", text: "Quién entra al sistema y con qué permisos.", how: "Creá un usuario por persona. Si alguien se va, desactivalo.", adminOnly: true },
  { path: "/panel/cuenta", title: "Mi cuenta", text: "Tus datos y tu contraseña.", how: "Cambiá la contraseña temporal apenas ingreses." },
];

export const sectionsFor = (isAdmin: boolean) => sections.filter((s) => isAdmin || !s.adminOnly);

export const sectionAt = (path: string) =>
  [...sections].sort((a, b) => b.path.length - a.path.length).find((s) => path === s.path || (s.path !== "/panel" && path.startsWith(`${s.path}/`)));

export const sectionTopic = (s: Section): Topic => ({
  id: `seccion-${s.path}`, question: `¿Para qué sirve ${s.title}?`, keywords: [s.title.toLowerCase()], answer: [s.text, s.how],
  links: [{ href: s.path, label: `Abrir ${s.title}` }],
});
