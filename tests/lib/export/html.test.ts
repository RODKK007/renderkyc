import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { generarHtml, nombreArchivo } from "@/lib/export/html";
import type { Formulario } from "@/lib/template/schema";

// Datos inventados, sin personas reales.
const f: Formulario = {
  id: "f1",
  titulo: "KYC <prueba> & cía",
  tipoPersona: "natural",
  creadoEn: "2026-12-14T10:00:00.000Z",
  actualizadoEn: "2026-12-14T10:00:00.000Z",
  secciones: [
    {
      id: "s1",
      titulo: "Datos personales",
      preguntas: [
        { id: "nombre", texto: "Nombre <script>alert(1)</script>", tipo: "texto_corto", obligatoria: true },
        { id: "ingreso", texto: "Ingreso mensual", tipo: "texto_corto", formato: "moneda", obligatoria: false },
        { id: "parte", texto: "Participación", tipo: "texto_corto", formato: "porcentaje", obligatoria: false },
        { id: "dir", texto: "Dirección", tipo: "parrafo", obligatoria: true },
        { id: "nac", texto: "Fecha de nacimiento", tipo: "fecha", obligatoria: true },
        { id: "pais", texto: "País", tipo: "lista_opciones", listaPredefinida: "pais", permiteOtra: true, obligatoria: true },
        { id: "color", texto: "Color", tipo: "lista_opciones", opciones: ["Rojo", "Azul"], obligatoria: false },
      ],
    },
    {
      id: "s2",
      titulo: "PEP",
      preguntas: [
        { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true },
        { id: "cargo", texto: "Cargo", tipo: "texto_corto", obligatoria: true, condicion: { preguntaId: "pep", valorEsperado: "Sí" } },
        { id: "inst", texto: "Institución", tipo: "texto_corto", obligatoria: false, condicion: { preguntaId: "cargo", valorEsperado: "x" } },
      ],
    },
  ],
};

const abrir = (scripts = false) =>
  new JSDOM(generarHtml(f), scripts ? { runScripts: "dangerously" } : {});

describe("generarHtml", () => {
  it("es un documento completo en español con el título escapado", () => {
    const html = generarHtml(f);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    const { document } = abrir().window;
    expect(document.documentElement.lang).toBe("es");
    expect(document.title).toBe("KYC <prueba> & cía");
    expect(document.querySelector("h1")?.textContent).toBe("KYC <prueba> & cía");
  });

  it("escapa el texto de las preguntas (no se inyecta código)", () => {
    const { document } = abrir().window;
    expect(document.querySelectorAll("script").length).toBe(1); // solo el script propio
    expect(document.body.textContent).toContain("Nombre <script>alert(1)</script>");
  });

  it("numera las secciones y marca las obligatorias", () => {
    const { document } = abrir().window;
    const h2 = [...document.querySelectorAll("h2")].map((h) => h.textContent);
    expect(h2).toEqual(["1. Datos personales", "2. PEP"]);
    const nombre = document.getElementById("campo-nombre") as HTMLInputElement;
    expect(nombre.required).toBe(true);
    expect(document.querySelector('label[for="campo-nombre"]')?.textContent).toContain("*");
  });

  it("dibuja cada tipo de pregunta con su control", () => {
    const { document } = abrir().window;
    expect(document.querySelector("#campo-dir")?.tagName).toBe("TEXTAREA");
    expect(document.querySelector<HTMLInputElement>("#campo-nac")?.type).toBe("date");
    expect(document.querySelector("#campo-ingreso")?.closest(".pregunta")?.textContent).toContain("B/.");
    expect(document.querySelector("#campo-parte")?.closest(".pregunta")?.textContent).toContain("%");
    const radios = document.querySelectorAll<HTMLInputElement>('input[type="radio"][name="pep"]');
    expect([...radios].map((r) => r.value)).toEqual(["Sí", "No"]);
    const color = [...document.querySelectorAll("#campo-color option")].map((o) => o.textContent);
    expect(color).toEqual(["Elige una opción", "Rojo", "Azul"]);
  });

  it("resuelve las listas preparadas y agrega «Otra, especifique» con su campo", () => {
    const { document } = abrir().window;
    const opciones = [...document.querySelectorAll("#campo-pais option")].map((o) => o.textContent);
    expect(opciones).toContain("Panamá");
    expect(opciones.at(-1)).toBe("Otra, especifique");
    expect(document.getElementById("campo-pais-otra")).not.toBeNull();
  });

  it("las preguntas condicionales empiezan ocultas y aparecen con la respuesta (en cadena)", () => {
    const { window } = abrir(true);
    const { document } = window;
    const bloque = (id: string) => document.getElementById(`campo-${id}`)!.closest<HTMLElement>(".pregunta")!;
    expect(bloque("cargo").hidden).toBe(true);
    expect(bloque("inst").hidden).toBe(true);

    const si = document.querySelector<HTMLInputElement>('input[name="pep"][value="Sí"]')!;
    si.checked = true;
    si.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(bloque("cargo").hidden).toBe(false);

    const cargo = document.getElementById("campo-cargo") as HTMLInputElement;
    cargo.value = "x";
    cargo.dispatchEvent(new window.Event("input", { bubbles: true }));
    expect(bloque("inst").hidden).toBe(false);

    const no = document.querySelector<HTMLInputElement>('input[name="pep"][value="No"]')!;
    no.checked = true;
    no.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(bloque("cargo").hidden).toBe(true);
    expect(bloque("inst").hidden).toBe(true); // se oculta en cadena
    // Un campo oculto no se exige.
    expect(cargo.required).toBe(false);
  });

  it("el campo «Otra» aparece solo al elegir esa opción", () => {
    const { window } = abrir(true);
    const { document } = window;
    const otra = document.getElementById("campo-pais-otra")!.closest<HTMLElement>(".otra")!;
    expect(otra.hidden).toBe(true);
    const pais = document.getElementById("campo-pais") as HTMLSelectElement;
    pais.value = "Otra, especifique";
    pais.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(otra.hidden).toBe(false);
  });

  it("tiene un botón para imprimir que no sale en la impresión", () => {
    const { document } = abrir().window;
    const boton = [...document.querySelectorAll("button")].find((b) => b.textContent === "Imprimir");
    expect(boton?.classList.contains("no-imprimir")).toBe(true);
    expect(generarHtml(f)).toContain("@media print");
  });

  it("sin JavaScript, las preguntas condicionales y «Otra» quedan visibles", () => {
    const { document } = abrir(false).window;
    expect(document.querySelectorAll(".pregunta[hidden], .otra[hidden]").length).toBe(0);
  });

  it("la nota de una condicional describe a su control", () => {
    const { document } = abrir().window;
    const cargo = document.getElementById("campo-cargo")!;
    const nota = document.getElementById(cargo.getAttribute("aria-describedby")!);
    expect(nota?.textContent).toContain("Este campo aparece solo porque");
  });

  it("en una lista obligatoria, «Especifique» se exige al elegir «Otra»", () => {
    const { window } = abrir(true);
    const { document } = window;
    const detalle = document.getElementById("campo-pais-otra") as HTMLInputElement;
    expect(detalle.required).toBe(false);
    const pais = document.getElementById("campo-pais") as HTMLSelectElement;
    pais.value = "Otra, especifique";
    pais.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(detalle.required).toBe(true);
  });

  it("al imprimir sin respuesta, las listas cortas muestran sus opciones y las largas una línea", () => {
    const { document } = abrir().window;
    const color = document.getElementById("campo-color")!.closest(".pregunta")!.querySelector(".impreso");
    expect([...color!.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["Rojo", "Azul"]);
    const pais = document.getElementById("campo-pais")!.closest(".pregunta")!.querySelector(".impreso");
    expect(pais?.querySelector("li")).toBeNull();
    expect(pais?.classList.contains("linea")).toBe(true);
    expect(generarHtml(f)).toMatch(/@media print[\s\S]*\.impreso/);
  });
});

describe("nombreArchivo", () => {
  it("convierte el título en un nombre de archivo simple", () => {
    expect(nombreArchivo("KYC persona natural - dic 2026", "html")).toBe("kyc-persona-natural-dic-2026.html");
    expect(nombreArchivo("Señor ¿Árbol?", "html")).toBe("senor-arbol.html");
    expect(nombreArchivo("  ", "html")).toBe("formulario.html");
  });
});

describe("listas de varias respuestas", () => {
  const multiple: Formulario = {
    ...f,
    secciones: [
      {
        id: "s",
        titulo: "S",
        preguntas: [
          {
            id: "prod",
            texto: "Productos",
            tipo: "lista_opciones",
            opciones: ["Fondos", "Bonos"],
            permiteOtra: true,
            seleccionMultiple: true,
            obligatoria: true,
          },
        ],
      },
    ],
  };
  const abrirMultiple = () =>
    new JSDOM(generarHtml(multiple), { runScripts: "dangerously" });

  it("se dibujan como casillas cuadradas dentro de un grupo con su título", () => {
    const doc = abrirMultiple().window.document;
    const grupo = doc.querySelector("fieldset")!;
    expect(grupo.querySelector("legend")!.textContent).toContain("Productos");
    const casillas = [
      ...grupo.querySelectorAll<HTMLInputElement>("input[type=checkbox]"),
    ];
    expect(casillas.map((c) => c.value)).toEqual([
      "Fondos",
      "Bonos",
      "Otra, especifique",
    ]);
    expect(doc.querySelector("select")).toBeNull();
  });

  it("obligatoria: se exige marcar al menos una, no todas", () => {
    const { window } = abrirMultiple();
    const casillas = [
      ...window.document.querySelectorAll<HTMLInputElement>(
        "input[type=checkbox]",
      ),
    ];
    expect(casillas.every((c) => c.required)).toBe(true);
    casillas[1].checked = true;
    casillas[1].dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(casillas.some((c) => c.required)).toBe(false);
  });

  it("«Especifique» aparece al marcar «Otra»", () => {
    const { window } = abrirMultiple();
    const otra = window.document.querySelector<HTMLElement>(".otra")!;
    expect(otra.hidden).toBe(true);
    const casilla = window.document.querySelector<HTMLInputElement>(
      'input[value="Otra, especifique"]',
    )!;
    casilla.checked = true;
    casilla.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(otra.hidden).toBe(false);
  });
});

describe("campos de párrafo en el HTML", () => {
  it("no se salen del ancho ni se estiran a mano, y crecen con el texto", () => {
    const html = generarHtml(f);
    expect(html).toMatch(/textarea \{[^}]*resize: none/);
    expect(html).toMatch(/textarea \{[^}]*field-sizing: content/);
    const { window } = abrir(true);
    // Navegador sin field-sizing: el script ajusta el alto.
    Object.defineProperty(window, "CSS", { configurable: true, value: { supports: () => false } });
    const area = window.document.querySelector("textarea")!;
    Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => 140 });
    area.value = "Una dirección larga de prueba";
    area.dispatchEvent(new window.Event("input", { bubbles: true }));
    expect(area.style.height).toBe("140px");
  });
});

describe("generarHtml con secciones ocultas", () => {
  it("no incluye las secciones ocultas y numera solo las que se muestran", () => {
    const conOculta: Formulario = {
      ...f,
      secciones: [{ ...f.secciones[0], oculta: true }, f.secciones[1]],
    };
    const doc = new JSDOM(generarHtml(conOculta)).window.document;
    const titulos = [...doc.querySelectorAll("h2")].map((h) => h.textContent);
    expect(titulos).toEqual(["1. PEP"]);
    expect(doc.getElementById("campo-nombre")).toBeNull();
  });
});
