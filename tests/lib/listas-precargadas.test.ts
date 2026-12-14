import { describe, expect, it } from "vitest";
import {
  LISTAS,
  NOMBRES_LISTAS,
  opcionesDePregunta,
} from "@/lib/listas-precargadas";
import type { Pregunta } from "@/lib/template/schema";

describe("listas precargadas", () => {
  it("tiene las tres listas del modelo, sin vacíos ni repetidos", () => {
    for (const clave of ["pais", "tipo_identificacion", "origen_fondos"] as const) {
      const lista = LISTAS[clave];
      expect(lista.length).toBeGreaterThan(3);
      expect(lista.every((o) => o.trim() === o && o !== "")).toBe(true);
      expect(new Set(lista).size).toBe(lista.length);
      expect(NOMBRES_LISTAS[clave]).toBeTruthy();
    }
  });

  it("pone Panamá primero en la lista de países", () => {
    expect(LISTAS.pais[0]).toBe("Panamá");
    expect(LISTAS.pais.length).toBeGreaterThan(150);
  });

  it("incluye la cédula panameña y el pasaporte", () => {
    expect(LISTAS.tipo_identificacion).toEqual(
      expect.arrayContaining(["Cédula de identidad personal (Panamá)", "Pasaporte"]),
    );
  });
});

describe("opcionesDePregunta", () => {
  const base: Pregunta = { id: "p", texto: "x", tipo: "lista_opciones", obligatoria: true };

  it("resuelve la lista ya preparada desde el código", () => {
    expect(opcionesDePregunta({ ...base, listaPredefinida: "pais" })).toBe(LISTAS.pais);
  });

  it("usa las opciones escritas a mano cuando no hay lista preparada", () => {
    expect(opcionesDePregunta({ ...base, opciones: ["A", "B"] })).toEqual(["A", "B"]);
  });

  it("da Sí/No para preguntas de Sí o No", () => {
    expect(opcionesDePregunta({ ...base, tipo: "si_no" })).toEqual(["Sí", "No"]);
  });

  it("da una lista vacía para los demás tipos", () => {
    expect(opcionesDePregunta({ ...base, tipo: "fecha" })).toEqual([]);
  });
});
