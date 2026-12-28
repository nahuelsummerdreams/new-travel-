import { describe, expect, it } from "vitest";
import { listPrice, receiptCode } from "../src/lib/reservations";

describe("reservas", () => {
  it("multiplica sin errores de redondeo", () => expect(listPrice("1234.10", 3)).toBe(3702.3));
  it("numera comprobantes", () => expect(receiptCode(7)).toBe("00000007"));
});
