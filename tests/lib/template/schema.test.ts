import { describe, expect, it } from "vitest";
import {
  esquemaFormulario,
  esquemaPregunta,
  type Formulario,
  type Pregunta,
} from "@/lib/template/schema";

function pregunta(extra: Partial<Pregunta> = {}): Pregunta {
  return {
    id: "p1",
    texto: "Nombre completo",
    tipo: "texto_corto",
    obligatoria: true,
    ...extra,
  };
}

function formulario(preguntas: Pregunta[]): Formulario {
  return {
    id: "f1",
    titulo: "KYC persona natural",
    tipoPersona: "natural",
    secciones: [{ id: "s1", titulo: "Datos personales", preguntas }],
    creadoEn: "2026-12-14T10:00:00.000Z",
    actualizadoEn: "2026-12-14T10:00:00.000Z",
  };
}

function mensajes(resultado: { success: boolean; error?: { issues: { message: string }[] } }) {
  return resultado.error?.issues.map((i) => i.message) ?? [];
}

describe("esquemaPregunta", () => {
  it("acepta una pregunta de texto corto simple", () => {
    expect(esquemaPregunta.safeParse(pregunta()).success).toBe(true);
  });

  it("acepta los 5 tipos base", () => {
    for (const tipo of ["texto_corto", "parrafo", "fecha", "si_no"] as const) {
      expect(esquemaPregunta.safeParse(pregunta({ tipo })).success).toBe(true);
    }
    const lista = pregunta({ tipo: "lista_opciones", opciones: ["A", "B"] });
    expect(esquemaPregunta.safeParse(lista).success).toBe(true);
  });

  it("rechaza un tipo desconocido", () => {
    const r = esquemaPregunta.safeParse({ ...pregunta(), tipo: "numero" });
    expect(r.success).toBe(false);
  });

  it("rechaza el texto vacío o solo con espacios", () => {
    const r = esquemaPregunta.safeParse(pregunta({ texto: "   " }));
    expect(mensajes(r)).toContain("Escribe el texto de la pregunta.");
  });

  it("acepta formato moneda en texto corto", () => {
    const r = esquemaPregunta.safeParse(pregunta({ formato: "moneda" }));
    expect(r.success).toBe(true);
  });

  it("rechaza formato en un tipo que no es texto corto", () => {
    const r = esquemaPregunta.safeParse(pregunta({ tipo: "fecha", formato: "moneda" }));
    expect(mensajes(r)).toContain("El formato solo aplica a preguntas de texto corto.");
  });

  it("acepta una lista ya preparada sin opciones escritas", () => {
    const r = esquemaPregunta.safeParse(
      pregunta({ tipo: "lista_opciones", listaPredefinida: "pais", permiteOtra: true }),
    );
    expect(r.success).toBe(true);
  });

  it("rechaza una lista ya preparada que además trae opciones", () => {
    const r = esquemaPregunta.safeParse(
      pregunta({ tipo: "lista_opciones", listaPredefinida: "pais", opciones: ["Panamá", "Chile"] }),
    );
    expect(mensajes(r)).toContain(
      "Elige una lista ya preparada o escribe las opciones, no las dos cosas.",
    );
  });

  it("exige al menos 2 opciones no vacías en una lista hecha a mano", () => {
    const r = esquemaPregunta.safeParse(
      pregunta({ tipo: "lista_opciones", opciones: ["Única", "  "] }),
    );
    expect(mensajes(r)).toContain("La lista necesita al menos 2 opciones.");
  });

  it("rechaza opciones repetidas", () => {
    const r = esquemaPregunta.safeParse(
      pregunta({ tipo: "lista_opciones", opciones: ["Sí", "No", "Sí"] }),
    );
    expect(mensajes(r)).toContain("Hay opciones repetidas en la lista.");
  });

  it("rechaza opciones o lista ya preparada fuera de una lista de opciones", () => {
    const r1 = esquemaPregunta.safeParse(pregunta({ opciones: ["A", "B"] }));
    const r2 = esquemaPregunta.safeParse(pregunta({ listaPredefinida: "pais" }));
    const r3 = esquemaPregunta.safeParse(pregunta({ permiteOtra: true }));
    for (const r of [r1, r2, r3]) {
      expect(mensajes(r)).toContain("Las opciones solo aplican a preguntas de lista.");
    }
  });

  it("rechaza una condición con respuesta vacía", () => {
    const r = esquemaPregunta.safeParse(
      pregunta({ condicion: { preguntaId: "p0", valorEsperado: " " } }),
    );
    expect(mensajes(r)).toContain("Elige la respuesta que muestra esta pregunta.");
  });
});

describe("esquemaFormulario", () => {
  const pep = pregunta({ id: "pep", texto: "¿Es usted PEP?", tipo: "si_no" });
  const cargo = pregunta({
    id: "cargo",
    texto: "Cargo público",
    condicion: { preguntaId: "pep", valorEsperado: "Sí" },
  });

  it("acepta un formulario válido con una pregunta condicional", () => {
    expect(esquemaFormulario.safeParse(formulario([pep, cargo])).success).toBe(true);
  });

  it("acepta secciones sin preguntas", () => {
    expect(esquemaFormulario.safeParse(formulario([])).success).toBe(true);
  });

  it("rechaza títulos vacíos de formulario y de sección", () => {
    const f = formulario([]);
    const r = esquemaFormulario.safeParse({
      ...f,
      titulo: "",
      secciones: [{ ...f.secciones[0], titulo: " " }],
    });
    expect(mensajes(r)).toEqual(
      expect.arrayContaining([
        "Escribe el nombre del formulario.",
        "Escribe el título de la sección.",
      ]),
    );
  });

  it("rechaza ids repetidos de preguntas, aunque estén en secciones distintas", () => {
    const f = formulario([pep]);
    f.secciones.push({ id: "s2", titulo: "Otra", preguntas: [{ ...cargo, id: "pep" }] });
    const r = esquemaFormulario.safeParse(f);
    expect(r.success).toBe(false);
  });

  it("rechaza ids repetidos de secciones", () => {
    const f = formulario([]);
    f.secciones.push({ id: "s1", titulo: "Otra", preguntas: [] });
    expect(esquemaFormulario.safeParse(f).success).toBe(false);
  });

  it("rechaza una condición que apunta a una pregunta que no existe", () => {
    const r = esquemaFormulario.safeParse(
      formulario([{ ...cargo, condicion: { preguntaId: "nada", valorEsperado: "Sí" } }]),
    );
    expect(mensajes(r)).toContain(
      "La pregunta de la que depende debe estar antes en el formulario.",
    );
  });

  it("rechaza una condición que apunta a una pregunta posterior o a sí misma", () => {
    const despues = esquemaFormulario.safeParse(formulario([cargo, pep]));
    const mismo = esquemaFormulario.safeParse(
      formulario([{ ...pep, condicion: { preguntaId: "pep", valorEsperado: "Sí" } }]),
    );
    expect(despues.success).toBe(false);
    expect(mismo.success).toBe(false);
  });

  it("acepta una condición que depende de una pregunta de una sección anterior", () => {
    const f = formulario([pep]);
    f.secciones.push({ id: "s2", titulo: "Detalle", preguntas: [cargo] });
    expect(esquemaFormulario.safeParse(f).success).toBe(true);
  });

  it("exige que la pregunta de la que depende sea de Sí/No o de lista", () => {
    const texto = pregunta({ id: "pep", texto: "Texto libre" });
    const r = esquemaFormulario.safeParse(formulario([texto, cargo]));
    expect(mensajes(r)).toContain(
      "Solo puede depender de una pregunta de Sí/No o de lista de una sola respuesta.",
    );
  });

  it("exige que la respuesta esperada exista en la pregunta de la que depende", () => {
    const r = esquemaFormulario.safeParse(
      formulario([pep, { ...cargo, condicion: { preguntaId: "pep", valorEsperado: "Si" } }]),
    );
    expect(mensajes(r)).toContain(
      "La respuesta elegida no existe en la pregunta de la que depende.",
    );
  });

  it("rechaza tipoPersona desconocido", () => {
    const r = esquemaFormulario.safeParse({ ...formulario([]), tipoPersona: "mixta" });
    expect(r.success).toBe(false);
  });
});

describe("selección múltiple", () => {
  const lista = (extra: Partial<Pregunta> = {}) =>
    pregunta({ id: "m", tipo: "lista_opciones", opciones: ["A", "B"], seleccionMultiple: true, ...extra });

  it("una lista puede permitir varias respuestas", () => {
    expect(esquemaPregunta.safeParse(lista()).success).toBe(true);
    expect(esquemaPregunta.safeParse(lista({ opciones: undefined, listaPredefinida: "origen_fondos", permiteOtra: true })).success).toBe(true);
  });

  it("solo las listas pueden permitir varias respuestas", () => {
    expect(mensajes(esquemaPregunta.safeParse(pregunta({ seleccionMultiple: true })))).toContain(
      "Las opciones solo aplican a preguntas de lista.",
    );
  });

  it("ninguna pregunta puede depender de una lista de varias respuestas", () => {
    const r = esquemaFormulario.safeParse(
      formulario([lista(), pregunta({ id: "d", condicion: { preguntaId: "m", valorEsperado: "A" } })]),
    );
    expect(mensajes(r)).toContain("Solo puede depender de una pregunta de Sí/No o de lista de una sola respuesta.");
  });
});
