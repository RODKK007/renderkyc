import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  actualizarPregunta,
  agregarPregunta,
  agregarSeccion,
  eliminarPregunta,
  eliminarSeccion,
  moverPregunta,
  moverSeccion,
  renombrarFormulario,
  renombrarSeccion,
} from "@/lib/template/operaciones";
import { esquemaFormulario, type Formulario, type Pregunta } from "@/lib/template/schema";

const ANTES = "2026-12-14T10:00:00.000Z";
const AHORA = "2026-12-14T12:30:00.000Z";

const pep: Pregunta = { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true };
const cargo: Pregunta = {
  id: "cargo",
  texto: "Cargo público",
  tipo: "texto_corto",
  obligatoria: true,
  condicion: { preguntaId: "pep", valorEsperado: "Sí" },
};
const nombre: Pregunta = { id: "nombre", texto: "Nombre", tipo: "texto_corto", obligatoria: true };

function base(): Formulario {
  return {
    id: "f1",
    titulo: "KYC",
    tipoPersona: "natural",
    creadoEn: ANTES,
    actualizadoEn: ANTES,
    secciones: [
      { id: "s1", titulo: "Datos", preguntas: [nombre] },
      { id: "s2", titulo: "PEP", preguntas: [pep, cargo] },
    ],
  };
}

const textos = (f: Formulario, i: number) => f.secciones[i].preguntas.map((p) => p.id);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(AHORA));
});
afterEach(() => vi.useRealTimers());

describe("formulario y secciones", () => {
  it("renombra el formulario sin modificar el original y actualiza la fecha", () => {
    const f = base();
    const r = renombrarFormulario(f, "  KYC 2027 ");
    expect(r.titulo).toBe("KYC 2027");
    expect(r.actualizadoEn).toBe(AHORA);
    expect(f.titulo).toBe("KYC");
  });

  it("ignora un nombre vacío para que el formulario siga siendo válido", () => {
    const f = base();
    expect(renombrarFormulario(f, "  ")).toBe(f);
    expect(renombrarSeccion(f, "s1", "")).toBe(f);
  });

  it("agrega una sección vacía al final con el id recibido", () => {
    const r = agregarSeccion(base(), "s3");
    expect(r.secciones.at(-1)).toEqual({ id: "s3", titulo: "Nueva sección", preguntas: [] });
    expect(esquemaFormulario.safeParse(r).success).toBe(true);
  });

  it("renombra una sección", () => {
    expect(renombrarSeccion(base(), "s1", "Datos del cliente").secciones[0].titulo).toBe(
      "Datos del cliente",
    );
  });

  it("mueve una sección hacia abajo y hacia arriba; en el borde no cambia nada", () => {
    const abajo = moverSeccion(base(), "s1", "abajo");
    expect(abajo.formulario.secciones.map((s) => s.id)).toEqual(["s2", "s1"]);
    const borde = moverSeccion(base(), "s1", "arriba");
    expect(borde.formulario.secciones.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(borde.aviso).toBeUndefined();
  });

  it("no mueve una sección si una condición quedaría antes de su pregunta", () => {
    const f = base();
    f.secciones = [
      { id: "s1", titulo: "PEP", preguntas: [pep] },
      { id: "s2", titulo: "Detalle", preguntas: [cargo] },
    ];
    const r = moverSeccion(f, "s2", "arriba");
    expect(r.formulario).toBe(f);
    expect(r.aviso).toContain("«Cargo público» depende de «¿Es PEP?»");
  });

  it("al eliminar una sección quita las condiciones que dependían de ella", () => {
    const f = base();
    f.secciones = [
      { id: "s1", titulo: "PEP", preguntas: [pep] },
      { id: "s2", titulo: "Detalle", preguntas: [cargo] },
    ];
    const r = eliminarSeccion(f, "s1");
    expect(r.formulario.secciones.map((s) => s.id)).toEqual(["s2"]);
    expect(r.formulario.secciones[0].preguntas[0].condicion).toBeUndefined();
    expect(r.aviso).toContain("Cargo público");
    expect(esquemaFormulario.safeParse(r.formulario).success).toBe(true);
  });
});

describe("preguntas", () => {
  it("agrega una pregunta al final de la sección", () => {
    const nueva: Pregunta = { id: "n", texto: "Teléfono", tipo: "texto_corto", obligatoria: false };
    const r = agregarPregunta(base(), "s1", nueva);
    expect(textos(r.formulario, 0)).toEqual(["nombre", "n"]);
    expect(r.formulario.actualizadoEn).toBe(AHORA);
    expect(r.aviso).toBeUndefined();
  });

  it("al agregar una pregunta cuya condición ya no es válida, la quita y avisa", () => {
    const huerfana: Pregunta = { ...cargo, id: "n", texto: "Detalle", condicion: { preguntaId: "borrada", valorEsperado: "Sí" } };
    const r = agregarPregunta(base(), "s1", huerfana);
    expect(r.formulario.secciones[0].preguntas[1].condicion).toBeUndefined();
    expect(r.aviso).toContain("«Detalle»");
    expect(esquemaFormulario.safeParse(r.formulario).success).toBe(true);
  });

  it("actualiza una pregunta por su id", () => {
    const r = actualizarPregunta(base(), { ...nombre, texto: "Nombre completo" });
    expect(r.formulario.secciones[0].preguntas[0].texto).toBe("Nombre completo");
    expect(r.aviso).toBeUndefined();
  });

  it("si la pregunta deja de ser de Sí/No, quita las condiciones que dependían de ella", () => {
    const r = actualizarPregunta(base(), { ...pep, tipo: "texto_corto" });
    expect(r.formulario.secciones[1].preguntas[1].condicion).toBeUndefined();
    expect(r.aviso).toContain("Cargo público");
  });

  it("si se quita la opción esperada de una lista, quita la condición", () => {
    const f = base();
    const lista: Pregunta = {
      ...pep,
      tipo: "lista_opciones",
      opciones: ["Sí", "No", "No sabe"],
    };
    f.secciones[1].preguntas = [lista, cargo];
    const sigue = actualizarPregunta(f, { ...lista, opciones: ["Sí", "No"] });
    expect(sigue.formulario.secciones[1].preguntas[1].condicion).toBeDefined();
    const quitada = actualizarPregunta(f, { ...lista, opciones: ["Tal vez", "No"] });
    expect(quitada.formulario.secciones[1].preguntas[1].condicion).toBeUndefined();
  });

  it("elimina una pregunta y quita la condición de las que dependían de ella", () => {
    const r = eliminarPregunta(base(), "pep");
    expect(textos(r.formulario, 1)).toEqual(["cargo"]);
    expect(r.formulario.secciones[1].preguntas[0].condicion).toBeUndefined();
    expect(r.aviso).toBe(
      "Se quitó la condición de estas preguntas, porque dependían de la que eliminaste: «Cargo público».",
    );
  });

  it("elimina una pregunta sin dependientes sin aviso", () => {
    const r = eliminarPregunta(base(), "nombre");
    expect(textos(r.formulario, 0)).toEqual([]);
    expect(r.aviso).toBeUndefined();
  });

  it("mueve una pregunta dentro de su sección", () => {
    const f = base();
    f.secciones[0].preguntas = [nombre, { ...nombre, id: "n2", texto: "Apellido" }];
    expect(textos(moverPregunta(f, "n2", "arriba").formulario, 0)).toEqual(["n2", "nombre"]);
    expect(moverPregunta(f, "n2", "abajo").formulario).toBe(f);
  });

  it("no deja una pregunta condicional por encima de la pregunta de la que depende", () => {
    const f = base();
    const r = moverPregunta(f, "cargo", "arriba");
    expect(r.formulario).toBe(f);
    expect(r.aviso).toBe(
      "No se puede mover: «Cargo público» depende de «¿Es PEP?», que debe ir antes.",
    );
    expect(moverPregunta(f, "pep", "abajo").aviso).toBeDefined();
  });
});
