import { describe, expect, it } from "vitest";
import { lanes, weekSegment } from "../src/lib/calendar";

const t = (departure_date: string, return_date: string) => ({ departure_date, return_date });

describe("líneas de viaje en el calendario", () => {
  it("no pisa viajes que se cruzan, ni el que sale el día que otro vuelve", () => {
    expect(lanes([t("2027-01-04", "2027-01-11"), t("2027-01-11", "2027-01-18"), t("2027-01-12", "2027-01-13")]).map((x) => x.lane)).toEqual([0, 1, 0]);
  });
  it("corta el viaje por semana y marca dónde empieza y termina", () => {
    expect(weekSegment("2027-01-04", "2027-01-06", "2027-01-13")).toEqual({ colStart: 5, colEnd: 15, starts: true, ends: false });
    expect(weekSegment("2027-01-11", "2027-01-06", "2027-01-13")).toEqual({ colStart: 1, colEnd: 7, starts: false, ends: true });
    expect(weekSegment("2027-01-18", "2027-01-06", "2027-01-13")).toBeNull();
  });
});
