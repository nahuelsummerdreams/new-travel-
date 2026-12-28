import { describe, expect, it } from "vitest";
import { toWhatsApp } from "../src/lib/whatsapp";

describe("teléfonos", () => {
  it.each(["11 2664-0521", "011 15 2664-0521", "+54 9 11 2664-0521", "54 11 2664 0521", "1126640521"])("%s", (v) => expect(toWhatsApp(v)).toBe("5491126640521"));
  it("rechaza incompletos", () => expect([toWhatsApp("2664-0521"), toWhatsApp(""), toWhatsApp(null)]).toEqual([null, null, null]));
});
