import { DestinationMap, type MapInfo } from "@/components/destination-map";
import { buildMap, MAP } from "@/lib/map";
import type { PublicPackage } from "@/lib/public-data";

export function MapSection({ packages, number }: { packages: PublicPackage[]; number: string | null }) {
  const { land, pins } = buildMap();
  const info: Record<string, MapInfo> = {};
  for (const pin of pins) {
    const p = packages.find((x) => x.destination === pin.name);
    if (p) info[pin.name] = { description: p.description, href: `/paquetes/${p.id}` };
  }
  return <DestinationMap land={land} pins={pins} info={info} number={number} width={MAP.width} height={MAP.height} />;
}
