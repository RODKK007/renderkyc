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

import { OPCIONES_TIPO, opcionDePregunta } from "@/lib/template/etiquetas";

describe("opciones de tipo de pregunta (8 en pantalla, 5 tipos en el modelo)", () => {
  it("ofrece las 8 opciones de la referencia, en orden", () => {
    expect(OPCIONES_TIPO.map((o) => o.etiqueta)).toEqual([
      "Texto corto",
      "Párrafo",
      "Numérico",
      "Moneda",
      "Porcentaje",
      "Fecha",
      "Sí o no",
      "Lista de opciones",
    ]);
  });

  it("numérico, moneda y porcentaje son texto corto con formato", () => {
    const moneda = OPCIONES_TIPO.find((o) => o.etiqueta === "Moneda")!;
    expect(moneda).toMatchObject({ tipo: "texto_corto", formato: "moneda" });
    expect(OPCIONES_TIPO.find((o) => o.etiqueta === "Texto corto")!.formato).toBeUndefined();
  });

  it("encuentra la opción de una pregunta guardada", () => {
    expect(opcionDePregunta("texto_corto", "porcentaje").etiqueta).toBe("Porcentaje");
    expect(opcionDePregunta("texto_corto", undefined).etiqueta).toBe("Texto corto");
    expect(opcionDePregunta("si_no", undefined).etiqueta).toBe("Sí o no");
  });
});

describe("describirPregunta con varias respuestas", () => {
  it("lo indica en el resumen", () => {
    expect(
      describirPregunta({ id: "m", texto: "P", tipo: "lista_opciones", opciones: ["A", "B"], seleccionMultiple: true, obligatoria: false }),
    ).toBe("Lista de opciones · 2 opciones · varias respuestas");
  });
});
