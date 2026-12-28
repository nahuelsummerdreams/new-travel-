import { describe, expect, it } from "vitest";
import { passengerStatus } from "../src/lib/documents";

const doc = (over: object) => ({ doc_type: "dni" as const, status: "complete" as const, expires_on: null, created_at: "2026-01-01", ...over });

describe("documentación", () => {
  it("sin documentos es No presentada", () => expect(passengerStatus([], "2026-12-28")).toBe("missing"));
  it("detecta vencidos", () => expect(passengerStatus([doc({ expires_on: "2026-01-01" })], "2026-12-28")).toBe("expired"));
  it("el documento nuevo reemplaza al viejo del mismo tipo", () =>
    expect(passengerStatus([doc({ expires_on: "2026-01-01" }), doc({ created_at: "2026-06-01", expires_on: "2030-01-01" })], "2026-12-28")).toBe("complete"));
  it("un pendiente de otro tipo pesa más que un completo", () =>
    expect(passengerStatus([doc({}), doc({ doc_type: "authorization", status: "pending" })], "2026-12-28")).toBe("pending"));
});
