import { describe, expect, it } from "vitest";
import { ajustarAlto } from "@/lib/ajustar-alto";

function areaCon(altoContenido: number) {
  const area = document.createElement("textarea");
  Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => altoContenido });
  return area;
}

describe("ajustarAlto", () => {
  it("da al cuadro el alto de su texto (sin barra interna)", () => {
    const area = areaCon(132);
    ajustarAlto(area);
    expect(area.style.height).toBe("132px");
  });

  it("vuelve a calcular cuando el texto cambia (también si se acorta)", () => {
    const area = areaCon(200);
    ajustarAlto(area);
    Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => 80 });
    ajustarAlto(area);
    expect(area.style.height).toBe("80px");
  });
});
