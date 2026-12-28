import { describe, expect, it } from "vitest";
import { packageSchema, parseAmount, tripSchema } from "../src/lib/catalog";

describe("importes", () => {
  it.each([["1.200.000", "1200000"], ["1.200.000,50", "1200000.50"], ["$ 950000", "950000"], ["1500.75", "1500.75"]])(
    "%s → %s", (input, output) => expect(parseAmount(input)).toBe(output));
  it.each(["", "abc", "-5", "1,234,5"])("rechaza %s", (v) => expect(parseAmount(v)).toBeNull());
});

const trip = {
  package_id: "5b0c9a4e-1f0a-4a0e-9a53-2f3a7b0b8c11", name: "Brasil Enero", departure_date: "2027-01-15",
  return_date: "2027-01-24", departure_time: "", return_time: "", meeting_point: "", transport: "", hotel: "",
  coordinator: "", notes: "", capacity: "40", price_per_passenger: "1.200.000", currency: "ARS", status: "confirmed",
};

describe("salidas y paquetes", () => {
  it("acepta una salida válida", () => expect(tripSchema.parse(trip)).toMatchObject({ capacity: 40, published: false }));
  it("rechaza regreso anterior", () => expect(tripSchema.safeParse({ ...trip, return_date: "2027-01-01" }).success).toBe(false));
  it("no publica borradores", () => expect(tripSchema.safeParse({ ...trip, status: "draft", published: "on" }).success).toBe(false));
  it("separa servicios por línea", () => expect(packageSchema.parse({
    name: "Brasil", destination: "Florianópolis", description: "", transport: "", hotel: "", meal_plan: "",
    included: "Hotel\n\n Traslados ", excluded: "", terms: "", notes: "", duration_days: "", reference_price: "",
    currency: "ARS", status: "draft",
  }).included).toEqual(["Hotel", "Traslados"]));
});
