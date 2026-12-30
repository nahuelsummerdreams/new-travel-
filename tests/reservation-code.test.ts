import { describe, expect, it } from "vitest";
import { parseReservationCode, reservationCode } from "../src/lib/reservations";

describe("código de reserva", () => {
  it("se muestra y se busca de varias formas", () => {
    expect(reservationCode(12)).toBe("NT-00012");
    for (const q of ["NT-00012", "nt12", " NT 12 ", "#12", "N.º 12", "12", "00012"]) expect(parseReservationCode(q), q).toBe(12);
    for (const q of ["30111222", "Ana", "NT-", ""]) expect(parseReservationCode(q), q).toBeNull();
  });
});
