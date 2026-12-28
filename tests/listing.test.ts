import { describe, expect, it } from "vitest";
import { columns, fingerprint, table, type ListRow } from "../src/lib/listing";

const row = (over: Partial<ListRow>): ListRow => ({
  last_name: "Gómez", first_name: "Ana", dni: "1", birth_date: null, phone: "11", hotel: null, room: null,
  status: "reserved", docs: "missing", ...over,
});

describe("listados", () => {
  it("los de proveedores no llevan dinero ni teléfono", () => {
    for (const f of ["habitaciones", "transporte"] as const) {
      const headers = columns[f].map((c) => c.header);
      for (const banned of ["Teléfono", "Saldo", "Pagado", "Total reserva"]) expect(headers).not.toContain(banned);
    }
  });
  it("por habitación ordena por número y deja los sin asignar al final", () =>
    expect(table([row({ dni: "a" }), row({ dni: "b", room: "10" }), row({ dni: "c", room: "2" })], "habitaciones").body.map((r) => r[3])).toEqual(["c", "b", "a"]));
  it("detecta cambios entre versiones sin importar el orden", () => {
    const a = row({ dni: "1" }), b = row({ dni: "2", last_name: "Paz" });
    expect(fingerprint([a, b])).toBe(fingerprint([b, a]));
    expect(fingerprint([a])).not.toBe(fingerprint([row({ dni: "1", room: "101" })]));
  });
});
