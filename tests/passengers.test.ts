import { describe, expect, it } from "vitest";
import { contactSchema, identitySchema, searchTerms } from "../src/lib/passengers";

describe("pasajeros", () => {
  it("busca sin acentos y entiende DNI con puntos", () => {
    expect(searchTerms("  Pérez, MARÍA ")).toEqual(["perez", "maria"]);
    expect(searchTerms("30.111.222")).toEqual(["30111222"]);
  });
  it("normaliza el DNI", () =>
    expect(identitySchema.parse({ first_name: "Ana", last_name: "Gil", dni: "30.111.222" }).dni).toBe("30111222"));
  it("rechaza nacimiento futuro y convierte vacíos en null", () => {
    expect(contactSchema.safeParse({ birth_date: "2999-01-01", email: "" }).success).toBe(false);
    expect(contactSchema.parse({ birth_date: "", email: "", phone: " " })).toMatchObject({ birth_date: null, email: null, phone: null });
  });
});
