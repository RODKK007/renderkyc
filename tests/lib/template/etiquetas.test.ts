import { describe, expect, it } from "vitest";
import { describirPregunta } from "@/lib/template/etiquetas";
import type { Pregunta } from "@/lib/template/schema";

const p = (extra: Partial<Pregunta>): Pregunta => ({
  id: "p",
  texto: "x",
  tipo: "texto_corto",
  obligatoria: true,
  ...extra,
});

describe("describirPregunta", () => {
  it("describe el tipo en lenguaje simple", () => {
    expect(describirPregunta(p({}))).toBe("Texto corto");
    expect(describirPregunta(p({ tipo: "si_no" }))).toBe("Sí o No");
    expect(describirPregunta(p({ formato: "moneda" }))).toBe("Texto corto · Moneda (B/.)");
  });

  it("describe las listas", () => {
    expect(describirPregunta(p({ tipo: "lista_opciones", listaPredefinida: "pais" }))).toBe(
      "Lista de opciones · País",
    );
    expect(
      describirPregunta(p({ tipo: "lista_opciones", opciones: ["A", "B", "C"], permiteOtra: true })),
    ).toBe("Lista de opciones · 3 opciones · con «Otra, especifique»");
  });
});
