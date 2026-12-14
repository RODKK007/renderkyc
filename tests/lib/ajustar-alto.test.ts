import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ajustarAlto } from "@/lib/ajustar-alto";

function areaCon(altoContenido: number) {
  const area = document.createElement("textarea");
  Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => altoContenido });
  return area;
}

describe("ajustarAlto (navegador sin field-sizing)", () => {
  beforeEach(() => vi.stubGlobal("CSS", { supports: () => false }));
  afterEach(() => vi.unstubAllGlobals());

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

describe("ajustarAlto donde el navegador ya ajusta solo", () => {
  it("no fija un alto (field-sizing: content se encarga)", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const area = areaCon(300);
    ajustarAlto(area);
    expect(area.style.height).toBe("");
    vi.unstubAllGlobals();
  });
});
