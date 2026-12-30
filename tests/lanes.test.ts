import { describe, expect, it } from "vitest";
import { lanes, weekSegment } from "../src/lib/calendar";

const t = (departure_date: string, return_date: string) => ({ departure_date, return_date });

describe("líneas de viaje en el calendario", () => {
  it("comparte renglón cuando uno termina a la mañana y otro ingresa esa tarde; no pisa los que se cruzan", () => {
    expect(lanes([t("2027-01-04", "2027-01-11"), t("2027-01-11", "2027-01-18"), t("2027-01-12", "2027-01-13")]).map((x) => x.lane)).toEqual([0, 0, 1]);
  });
  it("ingresa en el segundo casillero, termina en el primero y se corta por semana", () => {
    expect(weekSegment("2027-01-04", "2027-01-06", "2027-01-13")).toEqual({ colStart: 6, colEnd: 15, starts: true, ends: false });
    expect(weekSegment("2027-01-11", "2027-01-06", "2027-01-13")).toEqual({ colStart: 1, colEnd: 6, starts: false, ends: true });
    expect(weekSegment("2027-01-04", "2027-01-05", "2027-01-05")).toEqual({ colStart: 3, colEnd: 5, starts: true, ends: true });
    expect(weekSegment("2027-01-18", "2027-01-06", "2027-01-13")).toBeNull();
  });
});
