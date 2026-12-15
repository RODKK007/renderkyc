import { describe, expect, it } from "vitest";
import {
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFHexString,
  PDFName,
  PDFOptionList,
  PDFRadioGroup,
  PDFString,
  PDFTextField,
  StandardFonts,
} from "pdf-lib";
import { generarPdf, partir } from "@/lib/export/pdf";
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
        {
          id: "nombre",
          texto: "Nombre completo",
          tipo: "texto_corto",
          obligatoria: true,
        },
        {
          id: "ingreso",
          texto: "Ingreso mensual",
          tipo: "texto_corto",
          formato: "moneda",
          obligatoria: false,
        },
        {
          id: "dir",
          texto: "Dirección de residencia",
          tipo: "parrafo",
          obligatoria: true,
        },
        {
          id: "nac",
          texto: "Fecha de nacimiento",
          tipo: "fecha",
          obligatoria: true,
        },
        {
          id: "pais",
          texto: "País",
          tipo: "lista_opciones",
          listaPredefinida: "pais",
          permiteOtra: true,
          obligatoria: true,
        },
        {
          id: "color",
          texto: "Color favorito",
          tipo: "lista_opciones",
          opciones: ["Rojo", "Azul"],
          obligatoria: false,
        },
      ],
    },
    {
      id: "s2",
      titulo: "PEP",
      preguntas: [
        { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true },
        {
          id: "cargo",
          texto: "Cargo",
          tipo: "texto_corto",
          obligatoria: true,
          condicion: { preguntaId: "pep", valorEsperado: "Sí" },
        },
      ],
    },
  ],
};

const leer = async (formulario = f) =>
  PDFDocument.load(await generarPdf(formulario));
const campo = async (nombre: string) =>
  (await leer()).getForm().getField(nombre);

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
      id: `p${i}`,
      texto: `Pregunta ${i}`,
      tipo: "parrafo",
      obligatoria: false,
    }));
    const doc = await leer({
      ...f,
      secciones: [{ id: "s", titulo: "Larga", preguntas: muchas }],
    });
    expect(doc.getPageCount()).toBeGreaterThan(3);
    expect(doc.getForm().getFields()).toHaveLength(60);
  });

  it("no falla con caracteres que la fuente no tiene (emojis, símbolos)", async () => {
    const raro: Formulario = {
      ...f,
      titulo: "Formulario 😀 ≥ 中文",
      secciones: [
        {
          id: "s",
          titulo: "Sección ✓",
          preguntas: [
            {
              id: "x",
              texto: "¿Ingresos ≥ B/. 10 000? 😀",
              tipo: "lista_opciones",
              opciones: ["Sí ✓", "No ✗"],
              obligatoria: false,
            },
          ],
        },
      ],
    };
    const doc = await leer(raro);
    expect(doc.getForm().getFields()).toHaveLength(1);
  });

  it("también sirve para un formulario sin secciones", async () => {
    const doc = await leer({ ...f, secciones: [] });
    expect(doc.getPageCount()).toBe(1);
  });

  it("cada campo lleva el texto de su pregunta como descripción (lectores de pantalla)", async () => {
    const tu = (await campo("nombre")).acroField.dict.get(PDFName.of("TU"));
    expect((tu as PDFHexString | PDFString).decodeText()).toBe(
      "Nombre completo",
    );
    const otra = (await campo("pais-otra")).acroField.dict.get(
      PDFName.of("TU"),
    );
    expect((otra as PDFHexString).decodeText()).toBe("País: especifique");
  });

  it("una opción larga ocupa varias líneas y empuja la fila siguiente", async () => {
    const larga =
      "Conservador: prefiero preservar mi capital aunque la ganancia sea baja y estable en el tiempo";
    const doc = await leer({
      ...f,
      secciones: [
        {
          id: "s",
          titulo: "Perfil",
          preguntas: [
            {
              id: "perfil",
              texto: "Perfil",
              tipo: "lista_opciones",
              opciones: [larga, "B", "C"],
              obligatoria: false,
            },
          ],
        },
      ],
    });
    const ys = (doc.getForm().getField("perfil") as PDFRadioGroup).acroField
      .getWidgets()
      .map((w) => w.getRectangle().y);
    // C (fila 2, columna 1) queda debajo de la opción larga, a más de una fila simple.
    expect(ys[0] - ys[2]).toBeGreaterThan(18);
  });

  it("opciones que quedan iguales o vacías al limpiarlas no rompen el PDF", async () => {
    const doc = await leer({
      ...f,
      secciones: [
        {
          id: "s",
          titulo: "S",
          preguntas: [
            {
              id: "x",
              texto: "Marca",
              tipo: "lista_opciones",
              opciones: ["✓", "✗", "Sí ✓", "Sí"],
              obligatoria: false,
            },
          ],
        },
      ],
    });
    const opciones = (
      doc.getForm().getField("x") as PDFRadioGroup
    ).getOptions();
    expect(new Set(opciones).size).toBe(opciones.length);
    expect(opciones.every((o) => o.trim() !== "")).toBe(true);
  });

  it("el párrafo ajusta el tamaño de letra al texto (todo queda a la vista)", async () => {
    const dir = (await campo("dir")) as PDFTextField;
    expect(dir.acroField.getDefaultAppearance()).toMatch(/ 0 Tf/);
    // Los campos de una línea mantienen su tamaño fijo.
    const nombre = (await campo("nombre")) as PDFTextField;
    expect(nombre.acroField.getDefaultAppearance()).toMatch(/ 10 Tf/);
  });

  it("listas de hasta 12 opciones (como origen de fondos) salen como casillas", async () => {
    const doc = await leer({
      ...f,
      secciones: [
        {
          id: "s",
          titulo: "S",
          preguntas: [
            {
              id: "of",
              texto: "Origen",
              tipo: "lista_opciones",
              listaPredefinida: "origen_fondos",
              permiteOtra: true,
              obligatoria: true,
            },
          ],
        },
      ],
    });
    expect(doc.getForm().getField("of")).toBeInstanceOf(PDFRadioGroup);
  });

  it("una pregunta más alta que una página continúa en la siguiente sin pisar el pie", async () => {
    const enorme = Array.from({ length: 900 }, (_, i) => `palabra${i}`).join(
      " ",
    );
    const doc = await leer({
      ...f,
      secciones: [
        {
          id: "s",
          titulo: "S",
          preguntas: [
            { id: "e", texto: enorme, tipo: "texto_corto", obligatoria: false },
          ],
        },
      ],
    });
    const rect = (doc.getForm().getField("e") as PDFTextField).acroField
      .getWidgets()[0]
      .getRectangle();
    expect(rect.y).toBeGreaterThanOrEqual(90);
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });
});

describe("partir", () => {
  it("corta por caracteres una palabra más ancha que el espacio", async () => {
    const fuente = await (
      await PDFDocument.create()
    ).embedFont(StandardFonts.Helvetica);
    const lineas = partir(
      "https://www.empresa-ejemplo-muy-larga.com.pa/contacto/servicios/consulta",
      fuente,
      10,
      120,
    );
    expect(lineas.length).toBeGreaterThan(1);
    for (const l of lineas)
      expect(fuente.widthOfTextAtSize(l, 10)).toBeLessThanOrEqual(120);
    expect(lineas.join("")).toBe(
      "https://www.empresa-ejemplo-muy-larga.com.pa/contacto/servicios/consulta",
    );
  });
});

describe("listas de varias respuestas", () => {
  const conPreguntas = (preguntas: Pregunta[]): Formulario => ({
    ...f,
    secciones: [{ id: "s", titulo: "S", preguntas }],
  });

  it("las cortas son casillas cuadradas, una por opción, con su descripción", async () => {
    const bytes = await generarPdf(
      conPreguntas([
        {
          id: "prod",
          texto: "Productos",
          tipo: "lista_opciones",
          opciones: ["Fondos", "Bonos"],
          permiteOtra: true,
          seleccionMultiple: true,
          obligatoria: true,
        },
      ]),
    );
    const form = (await PDFDocument.load(bytes)).getForm();
    const casillas = form.getFields().filter((c) => c instanceof PDFCheckBox);
    expect(casillas.map((c) => c.getName())).toEqual(["prod-1", "prod-2", "prod-3"]);
    expect(form.getFields().some((c) => c instanceof PDFRadioGroup)).toBe(false);
    const tu = casillas[0].acroField.dict.lookup(PDFName.of("TU"));
    expect((tu as PDFHexString).decodeText()).toBe("Productos: Fondos");
    const { width, height } = casillas[0].acroField.getWidgets()[0].getRectangle();
    expect(width).toBe(height);
    expect(form.getTextField("prod-otra")).toBeInstanceOf(PDFTextField);
  });

  it("las largas (países) son una lista en la que se pueden elegir varias", async () => {
    const bytes = await generarPdf(
      conPreguntas([
        {
          id: "paises",
          texto: "Países donde opera",
          tipo: "lista_opciones",
          listaPredefinida: "pais",
          seleccionMultiple: true,
          obligatoria: false,
        },
      ]),
    );
    const lista = (await PDFDocument.load(bytes)).getForm().getField("paises");
    expect(lista).toBeInstanceOf(PDFOptionList);
    expect((lista as PDFOptionList).isMultiselect()).toBe(true);
    expect((lista as PDFOptionList).getOptions()).toContain("Panamá");
  });
});

describe("generarPdf con secciones ocultas", () => {
  it("no crea campos para las preguntas de una sección oculta", async () => {
    const conOculta: Formulario = {
      ...f,
      secciones: f.secciones.map((s, i) => (i === 0 ? { ...s, oculta: true } : s)),
    };
    const doc = await PDFDocument.load(await generarPdf(conOculta));
    const nombres = doc.getForm().getFields().map((c) => c.getName());
    expect(nombres).not.toContain("nombre");
    expect(nombres.length).toBeGreaterThan(0);
  });
});
