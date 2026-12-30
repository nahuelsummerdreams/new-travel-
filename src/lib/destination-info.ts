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
  "Mar del Plata": {
    short: "La ciudad feliz: playas, rambla y noche.",
    text: "La ciudad balnearia más grande del país, con playas para elegir, la rambla, el puerto y mucho para hacer de noche.",
    highlights: ["La Rambla", "Lobos marinos", "Puerto"], idealFor: "Familias y grupos de amigos",
  },
  "Cataratas del Iguazú": {
    short: "Selva y saltos de agua en la triple frontera.",
    text: "Uno de los paisajes más impactantes del continente, rodeado de selva, con pasarelas para verlo de cerca.",
    highlights: ["Cataratas lado Brasil", "Ruinas de San Ignacio", "Minas de Wanda"], idealFor: "Amantes de la naturaleza",
  },
  "Federación": {
    short: "Aguas termales a orillas del lago, en Entre Ríos.",
    text: "Un destino tranquilo para descansar en las piletas termales y caminar junto al lago de Salto Grande.",
    highlights: ["Parque termal", "Lago de Salto Grande", "Costanera"], idealFor: "Parejas, familias y quienes buscan relax",
  },
  "San Rafael": {
    short: "Cañones y aguas color turquesa en Mendoza.",
    text: "Montañas, ríos y embalses, con el Cañón del Atuel como paseo infaltable.",
    highlights: ["Cañón del Atuel", "Valle Grande", "Bodegas"], idealFor: "Familias y grupos con ganas de aventura",
  },
  "Bombinhas": {
    short: "Playas transparentes en una península de Brasil.",
    text: "Un pueblo de Santa Catarina con muchas playas cercanas y mar claro, ideal para varios días sin apuro.",
    highlights: ["Praia de Bombas", "Mariscal", "Quatro Ilhas"], idealFor: "Familias y parejas",
  },
  "San Clemente": {
    short: "Playa y mar tranquilo en el Partido de La Costa.",
    text: "El primer balneario de la costa bonaerense, con playas amplias y paseos para toda la familia.",
    highlights: ["Muelle", "Faro San Antonio", "Peatonal"], idealFor: "Familias",
  },
  "Santa Teresita": {
    short: "Playa, muelle y centro a pocos pasos.",
    text: "Un balneario clásico de la Costa Atlántica, cómodo para caminar y disfrutar de la playa.",
    highlights: ["Muelle", "Peatonal", "Playas amplias"], idealFor: "Familias y grupos de jóvenes",
  },
  "Mar de Ajó": {
    short: "Costa serena con historia de pescadores.",
    text: "Playas extensas, muelle y un ritmo relajado para descansar del todo.",
    highlights: ["Muelle", "Costanera", "Playas extensas"], idealFor: "Familias y parejas",
  },
};
