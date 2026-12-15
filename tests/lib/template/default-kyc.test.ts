import { describe, expect, it } from "vitest";
import {
  crearFormulario,
  crearFormularioJuridica,
  crearFormularioNatural,
  crearFormularioVacio,
} from "@/lib/template/default-kyc";
import { esquemaFormulario } from "@/lib/template/schema";

function generadorFijo() {
  let n = 0;
  return () => `id-${++n}`;
}

const AHORA = new Date("2026-12-14T15:00:00.000Z");

describe("plantilla base de persona natural", () => {
  const f = crearFormularioNatural({ generarId: generadorFijo(), ahora: AHORA });

  it("es válida según el modelo", () => {
    const r = esquemaFormulario.safeParse(f);
    expect(r.error?.issues ?? []).toEqual([]);
  });

  it("tiene las 6 secciones base en orden", () => {
    expect(f.tipoPersona).toBe("natural");
    expect(f.secciones.map((s) => s.titulo)).toEqual([
      "Datos personales",
      "Actividad económica",
      "Perfil financiero",
      "Persona expuesta políticamente (PEP)",
      "Perfil del inversionista",
      "Declaración jurada y firma",
    ]);
  });

  it("usa las fechas recibidas para creadoEn y actualizadoEn", () => {
    expect(f.creadoEn).toBe(AHORA.toISOString());
    expect(f.actualizadoEn).toBe(AHORA.toISOString());
  });

  it("muestra el detalle de PEP solo si la respuesta es Sí", () => {
    const pep = f.secciones[3].preguntas;
    const esPep = pep.find((p) => p.texto.startsWith("¿Es usted, o ha sido"));
    expect(esPep?.tipo).toBe("si_no");
    const dependientes = pep.filter((p) => p.condicion?.preguntaId === esPep?.id);
    expect(dependientes.length).toBeGreaterThanOrEqual(3);
    expect(dependientes.every((p) => p.condicion?.valorEsperado === "Sí")).toBe(true);
  });

  it("la sección PEP sigue la Ley 23 de 2015", () => {
    const pep = f.secciones[3].preguntas;
    // Art. 34: la condición de PEP dura hasta 2 años después de dejar el cargo.
    expect(pep[0].texto).toBe(
      "¿Es usted, o ha sido en los últimos dos años, una persona expuesta políticamente (PEP)?",
    );
    // Art. 4, num. 3 y 13: estrecho colaborador y familiares cercanos.
    const relacionado = pep.find((p) => p.texto.includes("familiar cercano"));
    expect(relacionado?.texto).toBe("¿Es familiar cercano o estrecho colaborador de una PEP?");
    const tipo = pep.find((p) => p.texto === "Tipo de relación");
    expect(tipo?.opciones).toEqual([
      "Cónyuge",
      "Padre o madre",
      "Hijo o hija",
      "Hermano o hermana",
      "Estrecho colaborador",
    ]);
    // La ley dice «únicamente» esos familiares: no se ofrece «Otra».
    expect(tipo?.permiteOtra).toBeFalsy();
  });

  it("usa formatos y listas preparadas en lugar de tipos nuevos", () => {
    const todas = f.secciones.flatMap((s) => s.preguntas);
    expect(todas.some((p) => p.formato === "moneda")).toBe(true);
    expect(todas.some((p) => p.formato === "porcentaje")).toBe(true);
    expect(todas.some((p) => p.listaPredefinida === "pais")).toBe(true);
    expect(todas.some((p) => p.listaPredefinida === "tipo_identificacion")).toBe(true);
    expect(
      todas.some((p) => p.listaPredefinida === "origen_fondos" && p.permiteOtra),
    ).toBe(true);
    // La lista preparada no se copia dentro de la pregunta.
    expect(todas.filter((p) => p.listaPredefinida).every((p) => !p.opciones)).toBe(true);
  });

  it("genera ids nuevos en cada formulario creado", () => {
    const a = crearFormularioNatural();
    const b = crearFormularioNatural();
    expect(a.id).not.toBe(b.id);
    expect(a.secciones[0].id).not.toBe(b.secciones[0].id);
    expect(esquemaFormulario.safeParse(a).success).toBe(true);
  });
});

describe("plantilla mínima de persona jurídica", () => {
  const f = crearFormularioJuridica({ generarId: generadorFijo(), ahora: AHORA });

  it("es válida y es de persona jurídica", () => {
    expect(esquemaFormulario.safeParse(f).error?.issues ?? []).toEqual([]);
    expect(f.tipoPersona).toBe("juridica");
    expect(f.secciones.length).toBeGreaterThanOrEqual(3);
  });
});

describe("crearFormulario", () => {
  it("elige la plantilla según el tipo de persona", () => {
    expect(crearFormulario("natural").tipoPersona).toBe("natural");
    expect(crearFormulario("juridica").tipoPersona).toBe("juridica");
  });
});

describe("formulario en blanco y nombre propio", () => {
  it("crea un formulario vacío válido, sin secciones", () => {
    const f = crearFormularioVacio("juridica", {
      titulo: "KYC empresas 2027",
      generarId: generadorFijo(),
      ahora: AHORA,
    });
    expect(f).toMatchObject({
      id: "id-1",
      titulo: "KYC empresas 2027",
      tipoPersona: "juridica",
      secciones: [],
      creadoEn: AHORA.toISOString(),
    });
    expect(esquemaFormulario.safeParse(f).success).toBe(true);
  });

  it("la plantilla base usa el nombre elegido (sin espacios de más)", () => {
    const f = crearFormulario("natural", { titulo: "  Clientes nuevos  " });
    expect(f.titulo).toBe("Clientes nuevos");
    expect(f.secciones).toHaveLength(6);
  });

  it("sin nombre, usa el nombre de siempre", () => {
    expect(crearFormulario("natural", { titulo: "   " }).titulo).toBe("KYC persona natural");
    expect(crearFormularioVacio("natural").titulo).toBe("Formulario sin nombre");
  });
});
