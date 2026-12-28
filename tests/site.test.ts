import { describe, expect, it } from "vitest";
import { sceneFor } from "../src/components/scene";
import { normalizePhone, whatsappLink } from "../src/lib/site";

describe("sitio", () => {
  it("normaliza el número", () => expect(normalizePhone("+54 9 11 2345-6789")).toBe("5491123456789"));
  it("rechaza números cortos", () => expect(normalizePhone("1234")).toBeNull());
  it("arma el mensaje identificando el paquete", () =>
    expect(whatsappLink("5491100000000", "Consulto por Brasil & más")).toBe("https://wa.me/5491100000000?text=Consulto%20por%20Brasil%20%26%20m%C3%A1s"));
});

describe("ilustraciones", () => {
  it("elige el paisaje por destino", () =>
    expect(["Bariloche", "Villa Carlos Paz", "San Bernardo", "Florianópolis", "Madrid"].map(sceneFor))
      .toEqual(["nieve", "sierras", "costa", "playa", "ciudad"]));
});
