import "server-only";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";

export const places = [
  { name: "Camboriú", lon: -48.63, lat: -26.99, side: "up", area: "Santa Catarina, Brasil" },
  { name: "Florianópolis", lon: -48.55, lat: -27.6, side: "down", area: "Santa Catarina, Brasil" },
  { name: "Carlos Paz", lon: -64.5, lat: -31.42, side: "up", area: "Córdoba, Argentina" },
  { name: "San Bernardo", lon: -56.7, lat: -36.69, side: "down", area: "Buenos Aires, Argentina" },
  { name: "Bariloche", lon: -71.31, lat: -41.13, side: "down", area: "Río Negro, Argentina" },
] as const;

export const MAP = { width: 600, height: 760 };

/** Mapa dibujado en el servidor con datos de Natural Earth: sin servicios externos ni claves. */
export function buildMap() {
  const topology = world as unknown as Topology<{ countries: GeometryCollection }>;
  const countries = feature(topology, topology.objects.countries).features;
  const projection = geoMercator()
    .fitExtent([[24, 24], [MAP.width - 24, MAP.height - 24]], { type: "MultiPoint", coordinates: [[-74, -20], [-42, -20], [-74, -55], [-42, -55]] })
    .clipExtent([[0, 0], [MAP.width, MAP.height]]);
  const path = geoPath(projection);
  path.digits(1);
  // Argentina se dibuja completa, con Malvinas y Georgias del Sur, como en la cartografía oficial.
  const argentina = new Set(["032", "238", "239"]);
  return {
    land: countries.map((c) => ({ d: path(c) ?? "", home: argentina.has(String(c.id)) })).filter((c) => c.d),
    pins: places.map((p) => { const [x, y] = projection([p.lon, p.lat])!; return { name: p.name, area: p.area, side: p.side, x, y }; }),
  };
}
