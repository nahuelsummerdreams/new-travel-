/** Fotos de muestra por destino, con los datos de atribución que exige cada licencia. */
export type DestinationPhoto = { src: string; place: string; author: string; source: string; license?: "CC BY 2.0" };

const cc = "CC BY 2.0" as const;
export const destinationPhotos: Record<string, DestinationPhoto> = {
  "Florianópolis": { src: "/destinos/nt-floripa-playa.jpg", place: "Florianópolis", author: "New Travel", source: "" },
  "Camboriú": { src: "/destinos/nt-camboriu-teleferico.jpg", place: "Balneário Camboriú", author: "New Travel", source: "" },
  "Bariloche": { src: "/destinos/nt-bariloche-puente.jpg", place: "Bariloche", author: "New Travel", source: "" },
  "Carlos Paz": { src: "/destinos/carlos-paz.jpg", place: "Dique San Roque", author: "Gabi Lamberti", source: "https://www.flickr.com/photos/27025962@N00/3147743546", license: cc },
  // La toma es de Villa Gesell, en la misma costa: se aclara donde se muestra.
  "San Bernardo": { src: "/destinos/san-bernardo.jpg", place: "Costa atlántica (Villa Gesell)", author: "Nicolás Fazzioli", source: "https://www.flickr.com/photos/nfazzioli/89263907", license: cc },
};

const plain = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function photoFor(destination: string): DestinationPhoto | undefined {
  const name = plain(destination);
  return Object.entries(destinationPhotos).find(([key]) => name.includes(plain(key)))?.[1];
}
