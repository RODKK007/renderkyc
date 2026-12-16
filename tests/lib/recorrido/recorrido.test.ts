import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PASOS_EDITOR,
  PASOS_FORMULARIOS,
  type PasoRecorrido,
} from "@/lib/recorrido/pasos";
import { posicionarTarjeta } from "@/lib/recorrido/posicion";
import { marcarRecorridoVisto, recorridoVisto } from "@/lib/recorrido/visto";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("recorrido visto", () => {
  it("empieza sin ver y se recuerda por recorrido", () => {
    expect(recorridoVisto("editor")).toBe(false);
    marcarRecorridoVisto("editor");
    expect(recorridoVisto("editor")).toBe(true);
    expect(recorridoVisto("formularios")).toBe(false);
  });

  it("si el navegador no deja guardar, no insiste ni falla", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(recorridoVisto("editor")).toBe(true);
    expect(() => marcarRecorridoVisto("editor")).not.toThrow();
  });
});

describe("pasos de los recorridos", () => {
  const todos: [string, PasoRecorrido[]][] = [
    ["formularios", PASOS_FORMULARIOS],
    ["editor", PASOS_EDITOR],
  ];

  it.each(todos)("el recorrido %s tiene pasos con título y texto", (_, pasos) => {
    expect(pasos.length).toBeGreaterThanOrEqual(4);
    for (const p of pasos) {
      expect(p.titulo.trim()).not.toBe("");
      expect(p.texto.trim()).not.toBe("");
    }
  });

  it.each(todos)("el recorrido %s no repite destinos", (_, pasos) => {
    const destinos = pasos.flatMap((p) => (p.destino ? [p.destino] : []));
    expect(new Set(destinos).size).toBe(destinos.length);
  });

  it.each(todos)("el recorrido %s habla en palabras cotidianas", (_, pasos) => {
    const texto = pasos.map((p) => `${p.titulo} ${p.texto}`).join(" ");
    expect(texto).not.toMatch(/json|esquema|schema/i);
  });
});

describe("posicionarTarjeta", () => {
  const ventana = { ancho: 1200, alto: 800 };
  const tarjeta = { ancho: 360, alto: 200 };

  it("sin elemento que señalar, va al centro", () => {
    expect(posicionarTarjeta(null, tarjeta, ventana)).toEqual({
      top: 300,
      left: 420,
      lado: "centro",
    });
  });

  it("va debajo del elemento si cabe", () => {
    const r = posicionarTarjeta({ top: 100, left: 500, width: 200, height: 50 }, tarjeta, ventana);
    expect(r).toEqual({ top: 162, left: 420, lado: "abajo" });
  });

  it("va arriba si abajo no cabe", () => {
    const r = posicionarTarjeta({ top: 600, left: 500, width: 200, height: 50 }, tarjeta, ventana);
    expect(r).toEqual({ top: 388, left: 420, lado: "arriba" });
  });

  it("no se sale por los lados de la ventana", () => {
    expect(
      posicionarTarjeta({ top: 100, left: 0, width: 40, height: 40 }, tarjeta, ventana).left,
    ).toBe(16);
    expect(
      posicionarTarjeta({ top: 100, left: 1180, width: 20, height: 40 }, tarjeta, ventana).left,
    ).toBe(1200 - 360 - 16);
  });

  it("si el elemento ocupa casi toda la ventana, queda abajo, encima de él", () => {
    const r = posicionarTarjeta({ top: 50, left: 0, width: 1200, height: 700 }, tarjeta, ventana);
    expect(r).toEqual({ top: 800 - 200 - 16, left: 420, lado: "encima" });
  });

  it("un elemento sin tamaño (oculto) cuenta como si no hubiera", () => {
    const r = posicionarTarjeta({ top: 0, left: 0, width: 0, height: 0 }, tarjeta, ventana);
    expect(r.lado).toBe("centro");
  });
});
