/** Fotos de muestra por destino, con los datos de atribución que exige cada licencia. */
export type DestinationPhoto = { src: string; place: string; author: string; source: string; license?: "CC BY 2.0" };

const cc = "CC BY 2.0" as const;
export const destinationPhotos: Record<string, DestinationPhoto> = {
  "Florianópolis": { src: "/hero.jpg", place: "Florianópolis", author: "Archivo de New Travel", source: "" },
  "Camboriú": { src: "/destinos/camboriu.jpg", place: "Balneário Camboriú", author: "Gh0stman", source: "https://www.flickr.com/photos/ghostman/5161459466", license: cc },
  "Bariloche": { src: "/destinos/bariloche.jpg", place: "Bariloche", author: "Fede Nuñez, Pixelado*Photo_Pro", source: "https://www.flickr.com/photos/fedenunez/3866958278", license: cc },
  "Carlos Paz": { src: "/destinos/carlos-paz.jpg", place: "Dique San Roque", author: "Gabi Lamberti", source: "https://www.flickr.com/photos/27025962@N00/3147743546", license: cc },
  // La toma es de Villa Gesell, en la misma costa: se aclara donde se muestra.
  "San Bernardo": { src: "/destinos/san-bernardo.jpg", place: "Costa atlántica (Villa Gesell)", author: "Nicolás Fazzioli", source: "https://www.flickr.com/photos/nfazzioli/89263907", license: cc },
};

const plain = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function photoFor(destination: string): DestinationPhoto | undefined {
  const name = plain(destination);
  return Object.entries(destinationPhotos).find(([key]) => name.includes(plain(key)))?.[1];
}
