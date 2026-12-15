import { describe, expect, it } from "vitest";
import {
  exportarPlantilla,
  importarPlantilla,
  MAX_BYTES_PLANTILLA,
} from "@/lib/export/json";
import { crearFormularioNatural } from "@/lib/template/default-kyc";

let n = 0;
const nuevoId = () =>
  `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
const AHORA = new Date("2026-12-15T09:30:00.000Z");
const original = () => ({
  ...crearFormularioNatural({
    generarId: nuevoId,
    ahora: new Date("2026-12-01T10:00:00Z"),
  }),
  titulo: "KYC persona natural - dic 2026",
});

describe("exportarPlantilla", () => {
  it("guarda el formulario completo con una marca de RenderKYC", () => {
    const f = original();
    const datos = JSON.parse(exportarPlantilla(f, AHORA));
    expect(datos).toMatchObject({
      tipo: "renderkyc-plantilla",
      version: 1,
      exportadoEn: AHORA.toISOString(),
    });
    expect(datos.formulario).toEqual(f);
  });
});

describe("importarPlantilla", () => {
  it("devuelve una copia nueva: otro id y fechas de hoy, con las mismas secciones y preguntas", () => {
    const f = original();
    const r = importarPlantilla(exportarPlantilla(f, AHORA), {
      generarId: () => "11111111-1111-4111-8111-111111111111",
      ahora: AHORA,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.formulario.id).toBe("11111111-1111-4111-8111-111111111111");
    expect(r.formulario.creadoEn).toBe(AHORA.toISOString());
    expect(r.formulario.actualizadoEn).toBe(AHORA.toISOString());
    expect(r.formulario.titulo).toBe(f.titulo);
    expect(r.formulario.secciones).toEqual(f.secciones);
  });

  it("rechaza un archivo que no es de RenderKYC", () => {
    for (const texto of [
      "no es nada",
      "{}",
      "[1,2]",
      JSON.stringify({ tipo: "otra-app", formulario: {} }),
    ]) {
      const r = importarPlantilla(texto, { ahora: AHORA });
      expect(r).toEqual({
        ok: false,
        error: "El archivo no es una plantilla de RenderKYC.",
      });
    }
  });

  it("rechaza una versión más nueva que esta app", () => {
    const datos = JSON.parse(exportarPlantilla(original(), AHORA));
    const r = importarPlantilla(JSON.stringify({ ...datos, version: 2 }), {
      ahora: AHORA,
    });
    expect(r).toEqual({
      ok: false,
      error:
        "La plantilla se hizo con una versión más nueva de RenderKYC. Actualiza la app para cargarla.",
    });
  });

  it("rechaza una plantilla con errores y dice cuál", () => {
    const datos = JSON.parse(exportarPlantilla(original(), AHORA));
    datos.formulario.secciones[0].preguntas[0].texto = "  ";
    const r = importarPlantilla(JSON.stringify(datos), { ahora: AHORA });
    expect(r).toEqual({
      ok: false,
      error:
        "La plantilla tiene errores y no se cargó: Escribe el texto de la pregunta.",
    });
  });

  it("si el error no es uno de los mensajes propios, usa uno general en español", () => {
    const datos = JSON.parse(exportarPlantilla(original(), AHORA));
    delete datos.formulario.tipoPersona;
    const r = importarPlantilla(JSON.stringify(datos), { ahora: AHORA });
    expect(r).toEqual({
      ok: false,
      error:
        "La plantilla tiene errores y no se cargó: faltan datos o no son válidos.",
    });
  });

  it("rechaza un archivo demasiado grande sin leerlo", () => {
    const r = importarPlantilla("x".repeat(MAX_BYTES_PLANTILLA + 1), {
      ahora: AHORA,
    });
    expect(r).toEqual({
      ok: false,
      error: "El archivo es demasiado grande para ser una plantilla.",
    });
  });
});
