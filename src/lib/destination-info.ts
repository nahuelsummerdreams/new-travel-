/** Información general de cada destino. No promete servicios: lo que incluye cada viaje lo dice el paquete. */
export type DestinationInfo = { short: string; text: string; highlights: string[]; idealFor: string };

export const destinationInfo: Record<string, DestinationInfo> = {
  "Florianópolis": {
    short: "Isla de playas, morros y atardeceres en el sur de Brasil.",
    text: "Una isla con decenas de playas muy distintas entre sí: mar calmo para descansar, olas para surfear y lagunas entre los morros.",
    highlights: ["Playa de Jurerê", "Joaquina y sus dunas", "Lagoa da Conceição"], idealFor: "Familias, parejas y grupos de amigos",
  },
  "Camboriú": {
    short: "Playa en plena ciudad, con movimiento de día y de noche.",
    text: "Balneário Camboriú combina arena, rambla y una ciudad que no para: compras, gastronomía y vistas desde los morros.",
    highlights: ["Praia Central", "Teleférico a los morros", "Barra Sul"], idealFor: "Grupos de amigos y familias",
  },
  "Bariloche": {
    short: "Lagos, bosques y montañas en la Patagonia.",
    text: "Frente al lago Nahuel Huapi, con paisajes para recorrer todo el año, nieve en invierno y chocolate en cada cuadra.",
    highlights: ["Circuito Chico", "Cerro Catedral", "Lago Nahuel Huapi"], idealFor: "Amantes de la montaña y la naturaleza",
  },
  "Carlos Paz": {
    short: "Sierras, lago y noches de teatro en Córdoba.",
    text: "A orillas del lago San Roque, con ríos y sierras cerca, paseos tranquilos de día y espectáculos en temporada.",
    highlights: ["Lago San Roque", "Reloj Cucú", "Sierras y ríos"], idealFor: "Familias y escapadas cortas",
  },
  "San Bernardo": {
    short: "Playa amplia y peatonal en la Costa Atlántica.",
    text: "Un clásico del verano en el Partido de La Costa: playas anchas, centro para caminar y ambiente relajado.",
    highlights: ["Playas anchas", "Peatonal Chiozza", "Muelle"], idealFor: "Familias y grupos de jóvenes",
  },
};
