import { describe, expect, it } from "vitest";
import { compare, type Month } from "../src/lib/growth";

const series = Array.from({ length: 24 }, (_, i) => ({ month: `m${i}`, reservations: i < 12 ? 1 : 3, passengers: 0 }) as unknown as Month);

describe("crecimiento", () => {
  it("compara contra el período inmediatamente anterior", () =>
    expect(compare(series, "reservations", 12)).toMatchObject({ total: 36, before: 12, change: 200 }));
  it("sin base anterior no inventa porcentaje", () => expect(compare(series, "passengers", 6).change).toBeNull());
});
