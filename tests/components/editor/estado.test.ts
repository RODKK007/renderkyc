import { describe, expect, it } from "vitest";
import { estadoInicial, reducirEditor, type EstadoEditor } from "@/components/editor/estado";
import * as op from "@/lib/template/operaciones";
import type { Formulario } from "@/lib/template/schema";

const FECHA = "2026-12-14T10:00:00.000Z";
const f: Formulario = {
  id: "f1",
  titulo: "KYC",
  tipoPersona: "natural",
  creadoEn: FECHA,
  actualizadoEn: FECHA,
  secciones: [{ id: "s1", titulo: "Datos", preguntas: [] }],
};

const cargado = (): EstadoEditor => reducirEditor(estadoInicial, { tipo: "cargar", formulario: f });
const renombrar = (e: EstadoEditor, titulo: string) =>
  reducirEditor(e, { tipo: "cambiar", cambio: (x) => op.renombrarFormulario(x, titulo) });

describe("deshacer y rehacer en el editor", () => {
  it("al empezar no hay nada que deshacer ni rehacer", () => {
    const e = cargado();
    expect(e.pasado).toEqual([]);
    expect(e.futuro).toEqual([]);
    expect(reducirEditor(e, { tipo: "deshacer" })).toBe(e);
  });

  it("deshace y rehace cambios, y cada paso se vuelve a guardar", () => {
    let e = renombrar(renombrar(cargado(), "Uno"), "Dos");
    expect(e.formulario?.titulo).toBe("Dos");

    e = reducirEditor(e, { tipo: "deshacer" });
    expect(e.formulario?.titulo).toBe("Uno");
    expect(e.version).toBe(3);
    e = reducirEditor(e, { tipo: "deshacer" });
    expect(e.formulario?.titulo).toBe("KYC");
    expect(e.pasado).toEqual([]);

    e = reducirEditor(e, { tipo: "rehacer" });
    expect(e.formulario?.titulo).toBe("Uno");
    expect(e.futuro).toHaveLength(1);
  });

  it("un cambio nuevo borra lo que se podía rehacer", () => {
    let e = reducirEditor(renombrar(cargado(), "Uno"), { tipo: "deshacer" });
    e = renombrar(e, "Otro");
    expect(e.futuro).toEqual([]);
  });

  it("recuerda la descripción del último cambio para ofrecer deshacerlo", () => {
    const e = reducirEditor(cargado(), {
      tipo: "cambiar",
      cambio: (x) => op.eliminarSeccion(x, "s1"),
      descripcion: "Se eliminó la sección «Datos».",
    });
    expect(e.ultimoCambio).toBe("Se eliminó la sección «Datos».");
    expect(reducirEditor(e, { tipo: "deshacer" }).ultimoCambio).toBeUndefined();
  });

  it("guarda como mucho los últimos 50 cambios", () => {
    let e = cargado();
    for (let i = 0; i < 60; i++) e = renombrar(e, `N${i}`);
    expect(e.pasado).toHaveLength(50);
  });

  it("un aviso que no cambia nada no ofrece deshacer el cambio anterior", () => {
    let e = reducirEditor(cargado(), {
      tipo: "cambiar",
      cambio: (x) => op.eliminarSeccion(x, "s1"),
      descripcion: "Se eliminó la sección «Datos».",
    });
    e = reducirEditor(e, { tipo: "cambiar", cambio: (x) => ({ formulario: x, aviso: "No se puede mover." }) });
    expect(e.aviso).toBe("No se puede mover.");
    expect(e.ultimoCambio).toBeUndefined();
    expect(e.avisoDeshacible).toBe(false);
  });

  it("un aviso de un cambio que sí se hizo se puede deshacer", () => {
    const e = reducirEditor(cargado(), {
      tipo: "cambiar",
      cambio: (x) => ({ formulario: op.renombrarFormulario(x, "Otro"), aviso: "Ojo." }),
    });
    expect(e.aviso).toBe("Ojo.");
    expect(e.avisoDeshacible).toBe(true);
  });
});
