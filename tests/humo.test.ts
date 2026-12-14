import { describe, expect, it } from "vitest";

// Prueba de humo: confirma que Vitest, jsdom y jest-dom están bien configurados.
describe("configuración de pruebas", () => {
  it("corre en un entorno con DOM y matchers de jest-dom", () => {
    const div = document.createElement("div");
    div.textContent = "RenderKYC";
    document.body.appendChild(div);
    expect(div).toBeInTheDocument();
    expect(div).toHaveTextContent("RenderKYC");
  });
});
