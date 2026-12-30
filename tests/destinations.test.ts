import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { destinationPhotos, photoFor } from "../src/lib/destinations";

describe("fotos de destinos", () => {
  it("cada destino tiene su archivo y, si es de terceros, autor, fuente y licencia", () => {
    for (const p of Object.values(destinationPhotos)) {
      expect(existsSync(`public${p.src}`)).toBe(true);
      if (p.license) expect(p.author && p.source.startsWith("https://")).toBeTruthy();
    }
  });
  it("reconoce el destino aunque cambien acentos o tenga prefijo", () => {
    expect(photoFor("Villa Carlos Paz")?.src).toContain("carlos-paz");
    expect(photoFor("FLORIANOPOLIS")?.src).toBe("/destinos/nt-floripa-playa.jpg");
    expect(photoFor("Madrid")).toBeUndefined();
  });
});
