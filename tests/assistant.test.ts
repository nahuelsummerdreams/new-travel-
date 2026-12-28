import { describe, expect, it } from "vitest";
import { findTopic, panelTopics, suggestions, webTopics } from "../src/lib/assistant";

describe("asistente", () => {
  it.each([["como cargo una seña?", "pago"], ["Cargué MAL un pago", "error-pago"], ["necesito el listado en excel", "listado"], ["quiero cambiar mi contraseña", "clave"]])(
    "panel: %s → %s", (q, id) => expect(findTopic(panelTopics, q)?.id).toBe(id));
  it.each([["¿se puede pagar en cuotas?", "pagos"], ["que servicios tienen", "servicios"], ["viajo con menores", "documentos"]])(
    "web: %s → %s", (q, id) => expect(findTopic(webTopics, q)?.id).toBe(id));
  it("si no sabe, no inventa", () => expect(findTopic(webTopics, "xyzzy")).toBeNull());
  it("sugiere según la pantalla", () => expect(suggestions(panelTopics, "/panel/reservas/1")[0].id).toBe("pago"));
});
