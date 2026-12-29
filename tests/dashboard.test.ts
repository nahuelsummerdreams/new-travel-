import { describe, expect, it } from "vitest";
import { bar, change, lastSevenDays } from "../src/lib/dashboard";

describe("dashboard", () => {
  it("compara contra el mes anterior sin inventar", () => {
    expect(change(120, 100)).toEqual({ pct: 20, up: true });
    expect(change(80, 100)).toEqual({ pct: 20, up: false });
    expect(change(80, 0)).toBeNull();
  });
  it("arma los últimos 7 días", () => {
    const d = lastSevenDays("2027-01-07", [{ date: "2027-01-07", value: 10 }, { date: "2027-01-07", value: 5 }, { date: "2026-12-31", value: 99 }]);
    expect(d).toHaveLength(7);
    expect([d[0].date, d[6].value, d[0].value]).toEqual(["2027-01-01", 15, 0]);
  });
  it("ubica las salidas y recorta lo que queda fuera", () => {
    expect(bar("2027-01-01", 10, "2027-01-02", "2027-01-03")).toEqual({ left: 10, width: 20 });
    expect(bar("2027-01-01", 10, "2026-12-30", "2027-01-01")).toEqual({ left: 0, width: 10 });
    expect(bar("2027-01-01", 10, "2027-02-01", "2027-02-05")).toBeNull();
  });
});
