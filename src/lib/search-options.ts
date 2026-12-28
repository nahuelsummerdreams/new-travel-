import { label } from "@/lib/calendar";
import type { PublicPackage, PublicTrip } from "@/lib/public-data";

/** El buscador solo ofrece destinos y meses que tienen salidas publicadas. */
export function searchOptions(packages: PublicPackage[], trips: PublicTrip[]) {
  const byId = new Map(packages.map((p) => [p.id, p.destination]));
  const destinations = [...new Set(trips.map((t) => byId.get(t.package_id)).filter((d): d is string => !!d))].sort((a, b) => a.localeCompare(b, "es"));
  const months = [...new Set(trips.map((t) => t.departure_date.slice(0, 7)))].sort()
    .map((value) => ({ value, label: label("mes", `${value}-01`) }));
  return { destinations, months };
}
