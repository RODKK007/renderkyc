import { describe, expect, it } from "vitest";
import { PDFDocument, PDFDropdown, PDFRadioGroup, PDFTextField } from "pdf-lib";
import { generarPdf } from "@/lib/export/pdf";
import type { Formulario, Pregunta } from "@/lib/template/schema";

// Datos inventados, sin personas reales.
const f: Formulario = {
  id: "f1",
  titulo: "KYC persona natural «prueba» ñ ¿¡",
  tipoPersona: "natural",
  creadoEn: "2026-12-14T10:00:00.000Z",
  actualizadoEn: "2026-12-14T10:00:00.000Z",
  secciones: [
    {
      id: "s1",
      titulo: "Datos personales",
      preguntas: [
        { id: "nombre", texto: "Nombre completo", tipo: "texto_corto", obligatoria: true },
        { id: "ingreso", texto: "Ingreso mensual", tipo: "texto_corto", formato: "moneda", obligatoria: false },
        { id: "dir", texto: "Dirección de residencia", tipo: "parrafo", obligatoria: true },
        { id: "nac", texto: "Fecha de nacimiento", tipo: "fecha", obligatoria: true },
        { id: "pais", texto: "País", tipo: "lista_opciones", listaPredefinida: "pais", permiteOtra: true, obligatoria: true },
        { id: "color", texto: "Color favorito", tipo: "lista_opciones", opciones: ["Rojo", "Azul"], obligatoria: false },
      ],
    },
    {
      id: "s2",
      titulo: "PEP",
      preguntas: [
        { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true },
        { id: "cargo", texto: "Cargo", tipo: "texto_corto", obligatoria: true, condicion: { preguntaId: "pep", valorEsperado: "Sí" } },
      ],
    },
  ],
};

const leer = async (formulario = f) => PDFDocument.load(await generarPdf(formulario));
const campo = async (nombre: string) => (await leer()).getForm().getField(nombre);

describe("generarPdf", () => {
  it("es un PDF con el título del formulario y en español", async () => {
    const doc = await leer();
    expect(doc.getTitle()).toBe("KYC persona natural «prueba» ñ ¿¡");
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it("crea un campo de texto por pregunta de texto, y el párrafo es de varias líneas", async () => {
    expect(await campo("nombre")).toBeInstanceOf(PDFTextField);
    expect(await campo("ingreso")).toBeInstanceOf(PDFTextField);
    expect(await campo("nac")).toBeInstanceOf(PDFTextField);
    const dir = (await campo("dir")) as PDFTextField;
    expect(dir.isMultiline()).toBe(true);
    expect(((await campo("nombre")) as PDFTextField).isMultiline()).toBe(false);
  });

  it("Sí/No y las listas cortas son casillas de opción; las largas, una lista desplegable", async () => {
    const pep = (await campo("pep")) as PDFRadioGroup;
    expect(pep).toBeInstanceOf(PDFRadioGroup);
    expect(pep.getOptions()).toEqual(["Sí", "No"]);
    const color = (await campo("color")) as PDFRadioGroup;
    expect(color.getOptions()).toEqual(["Rojo", "Azul"]);
    const pais = (await campo("pais")) as PDFDropdown;
    expect(pais).toBeInstanceOf(PDFDropdown);
    expect(pais.getOptions()).toContain("Panamá");
    expect(pais.getOptions().at(-1)).toBe("Otra, especifique");
  });

  it("agrega el campo «Especifique» a las listas con «Otra»", async () => {
    expect(await campo("pais-otra")).toBeInstanceOf(PDFTextField);
  });

  it("marca como obligatorias las preguntas obligatorias", async () => {
    expect((await campo("nombre")).isRequired()).toBe(true);
    expect((await campo("pep")).isRequired()).toBe(true);
    expect((await campo("color")).isRequired()).toBe(false);
  });

  it("una pregunta condicional no se exige (depende de otra respuesta)", async () => {
    expect((await campo("cargo")).isRequired()).toBe(false);
  });

  it("pasa a una página nueva cuando no caben las preguntas", async () => {
    const muchas: Pregunta[] = Array.from({ length: 60 }, (_, i) => ({
      id: `p${i}`, texto: `Pregunta ${i}`, tipo: "parrafo", obligatoria: false,
    }));
    const doc = await leer({ ...f, secciones: [{ id: "s", titulo: "Larga", preguntas: muchas }] });
    expect(doc.getPageCount()).toBeGreaterThan(3);
    expect(doc.getForm().getFields()).toHaveLength(60);
  });

  it("no falla con caracteres que la fuente no tiene (emojis, símbolos)", async () => {
    const raro: Formulario = {
      ...f,
      titulo: "Formulario 😀 ≥ 中文",
      secciones: [{ id: "s", titulo: "Sección ✓", preguntas: [
        { id: "x", texto: "¿Ingresos ≥ B/. 10 000? 😀", tipo: "lista_opciones", opciones: ["Sí ✓", "No ✗"], obligatoria: false },
      ] }],
    };
    const doc = await leer(raro);
    expect(doc.getForm().getFields()).toHaveLength(1);
  });

  it("también sirve para un formulario sin secciones", async () => {
    const doc = await leer({ ...f, secciones: [] });
    expect(doc.getPageCount()).toBe(1);
  });
});
