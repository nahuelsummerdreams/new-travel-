/** New Asistente: guía con respuestas escritas. No usa servicios externos ni lee datos de pasajeros. */
export type Topic = {
  id: string; question: string; keywords: string[]; answer: string[];
  links?: { href: string; label: string }[]; adminOnly?: boolean; whatsapp?: string;
};

const normalize = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Puntúa por palabras clave; una clave de varias palabras vale más que una suelta. */
export function findTopic(topics: Topic[], text: string): Topic | null {
  const q = ` ${normalize(text).replace(/[^a-z0-9]+/g, " ").trim()} `;
  let best: Topic | null = null, score = 0;
  for (const topic of topics) {
    const s = topic.keywords.reduce((total, k) => total + (q.includes(` ${normalize(k)}`) ? k.split(" ").length : 0), 0);
    if (s > score) { best = topic; score = s; }
  }
  return best;
}

export const panelTopics: Topic[] = [
  { id: "pasajero", question: "¿Cómo cargo un pasajero?", keywords: ["pasajero", "cargar pasajero", "alta", "dni", "cliente", "duplicado"],
    answer: ["Entrá a Pasajeros → Nuevo pasajero.", "Completá sus datos y, abajo, elegí el paquete, la fecha, la habitación y con quién viaja.", "Si el DNI ya existe, te ofrezco abrir su ficha: no se crean duplicados.", "Revisá bien: después solo un socio puede corregir nombre, apellido o DNI."],
    links: [{ href: "/panel/pasajeros/nuevo", label: "Nuevo pasajero" }] },
  { id: "reserva", question: "¿Cómo hago una reserva?", keywords: ["reserva", "reservar", "nueva reserva", "familia", "acompanante", "titular"],
    answer: ["Entrá a Reservas → Nueva reserva y elegí la salida.", "Buscá cada pasajero por nombre o DNI y agregalo.", "Marcá quién es el titular y tocá Crear reserva.", "El precio se calcula solo."],
    links: [{ href: "/panel/reservas/nueva", label: "Nueva reserva" }] },
  { id: "pago", question: "¿Cómo registro un pago o una seña?", keywords: ["pago", "pagar", "sena", "cobro", "cobrar", "cuota", "registrar pago"],
    answer: ["Abrí la reserva y bajá a Registrar pago.", "Poné importe, concepto y medio de pago.", "El saldo se actualiza y se genera el comprobante. No se puede cobrar más que el saldo."],
    links: [{ href: "/panel/reservas?estado=con-saldo", label: "Reservas con saldo" }] },
  { id: "cuotas", question: "¿Cómo armo las cuotas y envío recordatorios?", keywords: ["cuotas", "plan de pago", "vencimiento", "recordatorio", "atrasado", "avisar"],
    answer: ["Abrí la reserva → Plan de cuotas: elegí cantidad y primer vencimiento.", "Con Enviar recordatorio por WhatsApp se abre el mensaje armado; lo enviás vos."], links: [{ href: "/panel/reservas", label: "Ir a Reservas" }] },
  { id: "comprobante", question: "¿Cómo imprimo un comprobante?", keywords: ["comprobante", "recibo", "imprimir comprobante", "factura"],
    answer: ["Abrí la reserva y tocá el número de comprobante del pago.", "Usá Imprimir o guardar PDF.", "Es un comprobante interno: no vale como factura."],
    links: [{ href: "/panel/reservas", label: "Ir a Reservas" }] },
  { id: "error-pago", question: "Cargué mal un pago, ¿qué hago?", keywords: ["anular", "mal un pago", "error", "equivoque", "borrar pago", "devolucion"],
    answer: ["Los pagos no se borran.", "Un socio abre la reserva, toca Anular pago y escribe el motivo. El original queda a la vista.", "Si sos de recepción, avisale a un socio."],
    links: [{ href: "/panel/reservas", label: "Ir a Reservas" }] },
  { id: "listado", question: "¿Cómo descargo el listado de pasajeros?", keywords: ["listado", "excel", "pdf", "exportar", "descargar", "lista", "transporte", "hotel"],
    answer: ["Entrá a Salidas y abrí la salida: ahí están Descargar Excel y Descargar PDF.", "Traen apellido, nombre, DNI y fecha de nacimiento. En Otros listados hay por habitación y transporte."],
    links: [{ href: "/panel/salidas", label: "Ir a Salidas" }] },
  { id: "consulta", question: "¿Cómo respondo una consulta de precio?", keywords: ["precio", "consulta", "cupos", "cuanto", "disponibilidad", "whatsapp"],
    answer: ["En Consulta rápida ves fecha, precio y lugares libres.", "Podés enviarlo por WhatsApp. Si no compra, anotalo en Interesados con la fecha para volver a escribirle."],
    links: [{ href: "/panel/consulta", label: "Abrir consulta rápida" }] },
  { id: "micaja", question: "¿Cómo cierro mi caja del día?", keywords: ["caja", "cierre", "rendir", "cobre", "dia"],
    answer: ["En Mi caja ves lo que registraste hoy, separado por medio de pago.", "Se puede imprimir para rendir."],
    links: [{ href: "/panel/mi-caja", label: "Abrir mi caja" }] },
  { id: "calendario", question: "¿Dónde veo las salidas del mes?", keywords: ["calendario", "salidas", "fechas", "mes", "semana", "viajando"],
    answer: ["En Cronograma ves el mes completo: cada salida ocupa sus días.", "Desde ahí, Ver calendario muestra año, semana y día."],
    links: [{ href: "/panel/cronograma", label: "Abrir cronograma" }] },
  { id: "habitaciones", question: "¿Cómo armo las habitaciones?", keywords: ["habitacion", "habitaciones", "rooming", "distribucion", "cuarto"],
    answer: ["Abrí la salida y tocá Habitaciones.", "Los socios crean habitaciones y asignan pasajeros; recepción consulta."],
    links: [{ href: "/panel/salidas", label: "Ir a Salidas" }] },
  { id: "documentos", question: "¿Cómo veo quién debe documentación?", keywords: ["documentacion", "documento", "pasaporte", "autorizacion", "vencido"],
    answer: ["En Documentación elegís la salida y ves los pendientes.", "Los archivos se cargan desde la ficha del pasajero. Editar o borrar es de los socios."],
    links: [{ href: "/panel/documentacion", label: "Ver pendientes" }] },
  { id: "buscar", question: "¿Cómo busco rápido algo?", keywords: ["buscar", "buscador", "encontrar", "donde esta"],
    answer: ["Usá el buscador de arriba: pasajero, DNI, salida o paquete."] },
  { id: "clave", question: "¿Cómo cambio mi contraseña?", keywords: ["contrasena", "clave", "password", "mi cuenta", "olvide"],
    answer: ["Entrá a Mi cuenta → Cambiar contraseña.", "Usá 10 caracteres o más. Si la olvidaste, avisale a un socio."],
    links: [{ href: "/panel/cuenta", label: "Mi cuenta" }] },
  { id: "paquete", adminOnly: true, question: "¿Cómo publico un paquete en la web?", keywords: ["publicar", "paquete", "producto", "pagina web", "foto", "fotos"],
    answer: ["En Paquetes abrí el producto y completá precio, hotel y servicios.", "Poné Estado: Activo, marcá Publicar en la web y guardá.", "En Fotos tocá Agregar foto; la primera es la portada.", "Para que aparezca una fecha, agregale una salida y marcala como publicada."],
    links: [{ href: "/panel/paquetes", label: "Ir a Paquetes" }] },
  { id: "salida", adminOnly: true, question: "¿Cómo creo una salida?", keywords: ["crear salida", "nueva salida", "cupos", "precio", "cronograma"],
    answer: ["Salidas → Nueva salida, elegí el paquete y completá fechas, cupos y precio.", "Dentro de la salida podés cargar el cronograma."],
    links: [{ href: "/panel/salidas/nueva", label: "Nueva salida" }] },
  { id: "cambiar-pasajeros", adminOnly: true, question: "¿Cómo cambio los pasajeros de una reserva?", keywords: ["cambiar pasajeros", "agregar pasajero", "quitar pasajero", "sumar a la reserva", "se baja"],
    answer: ["Abrí la reserva y tocá Cambiar pasajeros.", "Agregá o quitá personas y guardá: los pagos se conservan y el precio se ajusta."], links: [{ href: "/panel/reservas", label: "Ir a Reservas" }] },
  { id: "caja", adminOnly: true, question: "¿Cómo uso la caja?", keywords: ["caja", "egreso", "gasto", "ingreso", "ajuste", "devolver dinero"],
    answer: ["En Caja ves lo que entró y salió. Los pagos de pasajeros aparecen solos.", "Cargá gastos, otros ingresos o ajustes. Para devolver dinero, primero cancelá la reserva.", "Nada se borra: se anula con un motivo."], links: [{ href: "/panel/caja", label: "Abrir caja" }] },
  { id: "alertas", question: "¿Qué tengo pendiente?", keywords: ["alerta", "alertas", "pendiente", "notificacion", "que tengo que hacer"],
    answer: ["En Alertas ves salidas próximas, saldos, documentación y habitaciones sin asignar."], links: [{ href: "/panel/alertas", label: "Ver alertas" }] },
  { id: "reportes", adminOnly: true, question: "¿Dónde veo cómo venimos?", keywords: ["reporte", "reportes", "ventas", "crecimiento", "estadistica", "ganancia", "auditoria", "quien cambio"],
    answer: ["En Inicio tenés los gráficos de crecimiento.", "En Reportes filtrás por fecha, destino y estado.", "En Auditoría ves quién cambió qué."],
    links: [{ href: "/panel/reportes", label: "Reportes" }, { href: "/panel/auditoria", label: "Auditoría" }] },
  { id: "usuarios", adminOnly: true, question: "¿Cómo manejo los usuarios?", keywords: ["usuario", "usuarios", "recepcionista", "bloquear", "permisos"],
    answer: ["En Usuarios cambiás el rol o bloqueás el acceso al instante."], links: [{ href: "/panel/usuarios", label: "Usuarios" }] },
];

export const webTopics: Topic[] = [
  { id: "servicios", question: "¿Qué servicios ofrecen?", keywords: ["servicio", "servicios", "que hacen", "ofrecen", "agencia"],
    answer: ["New Travel organiza viajes grupales y paquetes turísticos.", "Cada paquete detalla transporte, hotel, comidas y qué incluye.", "La reserva se confirma con la agencia."],
    links: [{ href: "/paquetes", label: "Ver paquetes" }, { href: "/salidas", label: "Próximas salidas" }], whatsapp: "quiero saber más sobre sus servicios" },
  { id: "destinos", question: "¿A dónde puedo viajar?", keywords: ["destino", "destinos", "donde", "viajar", "brasil", "bariloche", "playa"],
    answer: ["Mirá los destinos publicados. Si el que buscás no está, pedilo y te respondemos."],
    links: [{ href: "/destinos", label: "Ver destinos" }], whatsapp: "quiero consultar por un destino" },
  { id: "salidas", question: "¿Qué salidas hay?", keywords: ["salida", "salidas", "fecha", "fechas", "cuando", "enero", "febrero", "julio"],
    answer: ["En Próximas salidas podés filtrar por destino y mes."], links: [{ href: "/salidas", label: "Buscar salidas" }] },
  { id: "reservar", question: "¿Cómo reservo?", keywords: ["reservar", "reserva", "como reservo", "comprar", "anotarme"],
    answer: ["1. Elegí el viaje.", "2. Escribinos y señá para asegurar tu lugar.", "3. Completá el saldo y la documentación antes de salir.", "Todavía no se reserva ni se paga desde la web."], whatsapp: "quiero reservar" },
  { id: "pagos", question: "¿Cómo se paga?", keywords: ["pago", "pagar", "cuotas", "sena", "precio", "cuanto", "tarjeta", "transferencia"],
    answer: ["Reservás con una seña y completás en pagos parciales, con comprobante por cada pago.", "Los medios y plazos te los confirma la agencia."], whatsapp: "quiero consultar formas de pago" },
  { id: "documentos", question: "¿Qué documentación necesito?", keywords: ["documentacion", "dni", "pasaporte", "menores", "autorizacion", "requisitos"],
    answer: ["Depende del destino y de la edad.", "Consultá antes de señar, sobre todo si viajan menores o salís del país."], whatsapp: "quiero saber qué documentación necesito" },
  { id: "cancelar", question: "¿Y si tengo que cancelar?", keywords: ["cancelar", "cancelacion", "devolucion", "reembolso"],
    answer: ["Las condiciones figuran en cada paquete. Pedilas antes de señar."], whatsapp: "quiero saber las condiciones de cancelación" },
  { id: "contacto", question: "Quiero hablar con una persona", keywords: ["contacto", "persona", "asesor", "telefono", "whatsapp", "direccion", "horario", "hola"],
    answer: ["Escribinos y te responde el equipo."], links: [{ href: "/contacto", label: "Contacto" }], whatsapp: "quiero hablar con un asesor" },
];

/** Sugerencias según la pantalla en la que está la persona. */
export function suggestions(topics: Topic[], path: string): Topic[] {
  const by: [string, string[]][] = [
    ["/panel/pasajeros", ["pasajero", "reserva", "documentos"]], ["/panel/reservas", ["pago", "comprobante", "error-pago"]],
    ["/panel/salidas", ["listado", "habitaciones", "salida"]], ["/panel/paquetes", ["paquete", "salida"]],
  ];
  const preferred = by.find(([prefix]) => path.startsWith(prefix))?.[1] ?? [];
  const first = preferred.flatMap((id) => topics.filter((t) => t.id === id));
  return [...first, ...topics.filter((t) => !first.includes(t))].slice(0, 5);
}
