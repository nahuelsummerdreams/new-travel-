import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, todayInArgentina } from "../src/lib/format";
import { navigationFor } from "../src/lib/roles";

describe("formato", () => {
  it("no corre la fecha por zona horaria", () => expect(formatDate("2027-01-05")).toContain("05"));
  it("usa el día de Argentina", () => expect(todayInArgentina(new Date("2027-01-01T01:00:00Z"))).toBe("2026-12-31"));
  it("muestra la moneda", () => expect(formatMoney("1200000.00", "ARS")).toContain("1.200.000"));
});

describe("navegación", () => {
  it("recepción no ve Usuarios", () =>
    expect(navigationFor("receptionist").map((i) => i.href)).not.toContain("/panel/usuarios"));
  it("socios ven Usuarios", () => expect(navigationFor("admin").map((i) => i.href)).toContain("/panel/usuarios"));
});
