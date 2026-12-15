import { describe, expect, it } from "vitest";
import {
  dependientesFueraDeSeccion,
  formularioParaEntregar,
  origenesPosibles,
  preguntasVisibles,
  valoresPosibles,
} from "@/lib/template/condiciones";
import type { Formulario, Pregunta } from "@/lib/template/schema";

const pep: Pregunta = { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true };
const cargo: Pregunta = {
  id: "cargo",
  texto: "Cargo",
  tipo: "lista_opciones",
  opciones: ["Ministro", "Diputado"],
  permiteOtra: true,
  obligatoria: true,
  condicion: { preguntaId: "pep", valorEsperado: "Sí" },
};
const detalle: Pregunta = {
  id: "detalle",
  texto: "Detalle del cargo",
  tipo: "parrafo",
  obligatoria: false,
  condicion: { preguntaId: "cargo", valorEsperado: "Ministro" },
};
const nombre: Pregunta = { id: "nombre", texto: "Nombre", tipo: "texto_corto", obligatoria: true };

const f: Formulario = {
  id: "f",
  titulo: "KYC",
  tipoPersona: "natural",
  creadoEn: "2026-12-14T10:00:00.000Z",
  actualizadoEn: "2026-12-14T10:00:00.000Z",
  secciones: [
    { id: "s1", titulo: "Datos", preguntas: [nombre] },
    { id: "s2", titulo: "PEP", preguntas: [pep, cargo, detalle] },
  ],
};

describe("valoresPosibles", () => {
  it("da Sí y No para una pregunta de Sí/No", () => {
    expect(valoresPosibles(pep)).toEqual(["Sí", "No"]);
  });

  it("incluye «Otra, especifique» si la lista lo permite", () => {
    expect(valoresPosibles(cargo)).toEqual(["Ministro", "Diputado", "Otra, especifique"]);
  });

  it("no da valores para preguntas de texto", () => {
    expect(valoresPosibles(nombre)).toEqual([]);
  });
});

describe("preguntasVisibles", () => {
  it("sin respuestas, oculta todas las preguntas condicionales", () => {
    expect([...preguntasVisibles(f, {})]).toEqual(["nombre", "pep"]);
  });

  it("muestra la pregunta cuando la respuesta coincide", () => {
    expect(preguntasVisibles(f, { pep: "Sí" }).has("cargo")).toBe(true);
    expect(preguntasVisibles(f, { pep: "No" }).has("cargo")).toBe(false);
  });

  it("oculta en cadena: si la pregunta de origen está oculta, su dependiente también", () => {
    const visibles = preguntasVisibles(f, { pep: "No", cargo: "Ministro" });
    expect(visibles.has("detalle")).toBe(false);
    expect(preguntasVisibles(f, { pep: "Sí", cargo: "Ministro" }).has("detalle")).toBe(true);
  });
});

describe("origenesPosibles", () => {
  it("para una pregunta existente, ofrece solo las de Sí/No o lista que van antes", () => {
    expect(origenesPosibles(f, { preguntaId: "detalle" }).map((p) => p.id)).toEqual([
      "pep",
      "cargo",
    ]);
    expect(origenesPosibles(f, { preguntaId: "pep" })).toEqual([]);
  });

  it("para una pregunta nueva al final de una sección, ofrece las de esa sección y las anteriores", () => {
    expect(origenesPosibles(f, { seccionId: "s1" })).toEqual([]);
    expect(origenesPosibles(f, { seccionId: "s2" }).map((p) => p.id)).toEqual(["pep", "cargo"]);
  });
});

describe("listas de varias respuestas", () => {
  const multiple: Pregunta = {
    id: "m", texto: "Productos", tipo: "lista_opciones", opciones: ["A", "B"], seleccionMultiple: true, obligatoria: false,
  };
  it("no ofrecen respuestas para condicionar otras preguntas", () => {
    expect(valoresPosibles(multiple)).toEqual([]);
    const f: Formulario = {
      id: "f", titulo: "F", tipoPersona: "natural", creadoEn: "2026-12-14T10:00:00.000Z", actualizadoEn: "2026-12-14T10:00:00.000Z",
      secciones: [{ id: "s", titulo: "S", preguntas: [multiple, pep, { ...cargo, condicion: undefined }] }],
    };
    expect(origenesPosibles(f, { preguntaId: "cargo" }).map((p) => p.id)).toEqual(["pep"]);
  });
});

describe("formulario para entregar (sin secciones ocultas)", () => {
  const f: Formulario = {
    id: "f1",
    titulo: "KYC",
    tipoPersona: "natural",
    creadoEn: "2026-12-14T10:00:00.000Z",
    actualizadoEn: "2026-12-14T10:00:00.000Z",
    secciones: [
      { id: "s1", titulo: "Datos", preguntas: [{ id: "n", texto: "Nombre", tipo: "texto_corto", obligatoria: true }] },
      { id: "s2", titulo: "PEP", oculta: true, preguntas: [{ id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true }] },
      {
        id: "s3",
        titulo: "Detalle",
        preguntas: [
          { id: "cargo", texto: "Cargo", tipo: "si_no", obligatoria: true, condicion: { preguntaId: "pep", valorEsperado: "Sí" } },
          { id: "inst", texto: "Institución", tipo: "texto_corto", obligatoria: true, condicion: { preguntaId: "cargo", valorEsperado: "Sí" } },
          { id: "tel", texto: "Teléfono", tipo: "texto_corto", obligatoria: true },
        ],
      },
    ],
  };

  it("quita las secciones ocultas y las preguntas que dependen de ellas", () => {
    const entregar = formularioParaEntregar(f);
    expect(entregar.secciones.map((s) => s.titulo)).toEqual(["Datos", "Detalle"]);
    expect(entregar.secciones[1].preguntas.map((p) => p.id)).toEqual(["tel"]);
  });

  it("sin secciones ocultas devuelve el mismo formulario", () => {
    const sinOcultas = { ...f, secciones: f.secciones.map((s) => ({ ...s, oculta: undefined })) };
    expect(formularioParaEntregar(sinOcultas)).toBe(sinOcultas);
  });
});

describe("dependientes fuera de una sección", () => {
  it("lista las preguntas de otras secciones que dependen de esa sección", () => {
    const entidad: Pregunta = { ...nombre, id: "entidad", texto: "Entidad", condicion: { preguntaId: "cargo", valorEsperado: "Ministro" } };
    const conOtra: Formulario = { ...f, secciones: [...f.secciones, { id: "s3", titulo: "Más", preguntas: [entidad] }] };
    expect(dependientesFueraDeSeccion(conOtra, "s2").map((p) => p.id)).toEqual(["entidad"]);
  });

  it("no cuenta las que dependen de otra pregunta de la misma sección", () => {
    expect(dependientesFueraDeSeccion(f, "s2")).toEqual([]);
    expect(dependientesFueraDeSeccion(f, "no-existe")).toEqual([]);
  });
});
