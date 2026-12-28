import type { Metadata } from "next";
import { Section } from "@/components/web";
import { destinationPhotos } from "@/lib/destinations";

export const metadata: Metadata = { title: "Créditos de fotos" };

export default function Credits() {
  return (
    <Section title="Créditos de fotos">
      <ul className="max-w-2xl space-y-3">
        {Object.values(destinationPhotos).filter((p) => p.license).map((p) => (
          <li key={p.src} className="rounded-2xl bg-white p-4 text-sm">
            <strong>{p.place}</strong> · foto de {p.author} ·{" "}
            <a className="text-brand-600 underline" href={p.source} target="_blank" rel="noopener">original</a> ·{" "}
            <a className="text-brand-600 underline" href="https://creativecommons.org/licenses/by/2.0/deed.es" target="_blank" rel="noopener">{p.license}</a>
            <span className="text-slate-500"> · recortada y redimensionada</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
