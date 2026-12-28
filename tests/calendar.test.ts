import { describe, expect, it } from "vitest";
import { days, isIsoDate, phaseOn, range, shift } from "../src/lib/calendar";

describe("calendario", () => {
  it("la grilla mensual son semanas completas desde lunes", () => {
    expect(range("mes", "2027-01-15")).toEqual({ start: "2026-12-28", end: "2027-01-31" });
    expect(days("2026-12-28", "2027-01-31")).toHaveLength(35);
  });
  it("cruza meses y años sin saltos", () => {
    expect(shift("mes", "2027-01-31", 1)).toBe("2027-02-01");
    expect(shift("mes", "2027-01-31", -1)).toBe("2026-12-01");
    expect(shift("semana", "2026-12-28", 1)).toBe("2027-01-04");
    expect(range("semana", "2027-01-03")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
  });
  it("distingue salida, viaje y regreso", () => {
    const t = { departure_date: "2027-01-05", return_date: "2027-01-08" };
    expect(["04", "05", "06", "08", "09"].map((d) => phaseOn(t, `2027-01-${d}`))).toEqual([null, "salida", "viajando", "regreso", null]);
  });
  it("rechaza fechas inexistentes", () => expect([isIsoDate("2027-02-30"), isIsoDate("x"), isIsoDate("2027-02-28")]).toEqual([false, false, true]));
});
