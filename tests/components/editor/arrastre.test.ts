import { describe, expect, it } from "vitest";
import { idArrastre, resolverArrastre } from "@/components/editor/arrastre";
import type { Formulario } from "@/lib/template/schema";

const f: Formulario = {
  id: "f",
  titulo: "F",
  tipoPersona: "natural",
  creadoEn: "2026-12-14T10:00:00.000Z",
  actualizadoEn: "2026-12-14T10:00:00.000Z",
  secciones: [
    { id: "s1", titulo: "A", preguntas: [{ id: "a", texto: "a", tipo: "parrafo", obligatoria: true }] },
    {
      id: "s2",
      titulo: "B",
      preguntas: [
        { id: "b", texto: "b", tipo: "parrafo", obligatoria: true },
        { id: "c", texto: "c", tipo: "parrafo", obligatoria: true },
      ],
    },
  ],
};
const ids = (r: ReturnType<typeof resolverArrastre>) =>
  r?.formulario.secciones.map((s) => `${s.id}:${s.preguntas.map((p) => p.id).join("")}`);

describe("resolverArrastre", () => {
  it("sección sobre sección: toma su lugar", () => {
    expect(ids(resolverArrastre(f, idArrastre.seccion("s2"), idArrastre.seccion("s1")))).toEqual([
      "s2:bc",
      "s1:a",
    ]);
  });

  it("pregunta sobre pregunta de otra sección: se pone en su lugar", () => {
    expect(ids(resolverArrastre(f, idArrastre.pregunta("a"), idArrastre.pregunta("c")))).toEqual([
      "s1:",
      "s2:bac",
    ]);
  });

  it("pregunta sobre una sección: va al final de esa sección", () => {
    expect(ids(resolverArrastre(f, idArrastre.pregunta("a"), idArrastre.seccion("s2")))).toEqual([
      "s1:",
      "s2:bca",
    ]);
  });

  it("pregunta dentro de su sección, hacia abajo", () => {
    expect(ids(resolverArrastre(f, idArrastre.pregunta("b"), idArrastre.pregunta("c")))).toEqual([
      "s1:a",
      "s2:cb",
    ]);
  });

  it("sin destino, o sección sobre pregunta de su misma sección: nada", () => {
    expect(resolverArrastre(f, idArrastre.pregunta("a"), null)).toBeNull();
    expect(resolverArrastre(f, idArrastre.seccion("s2"), idArrastre.pregunta("b"))).toBeNull();
  });
});

import { deteccionColisiones } from "@/components/editor/arrastre";
import type { ClientRect } from "@dnd-kit/core";

describe("deteccionColisiones con teclado (sin puntero)", () => {
  const rect = (top: number): ClientRect => ({ top, left: 0, width: 300, height: 40, bottom: top + 40, right: 300 });
  const contenedor = (id: string, data: Record<string, unknown> = {}) =>
    ({ id, key: id, data: { current: data }, disabled: false, node: { current: null }, rect: { current: null } }) as never;

  it("una pregunta puede llegar a una sección plegada o vacía", () => {
    const droppableRects = new Map([
      ["p:a", rect(0)],
      ["s:s2", rect(200)],
    ]);
    const r = deteccionColisiones({
      active: { id: "p:a", data: { current: {} }, rect: { current: { initial: null, translated: null } } },
      collisionRect: rect(195),
      droppableRects,
      droppableContainers: [contenedor("p:a"), contenedor("s:s2", { sinPreguntas: true })],
      pointerCoordinates: null,
    } as never);
    expect(r[0]?.id).toBe("s:s2");
  });
});

import { focoTrasSoltar } from "@/components/editor/arrastre";

describe("focoTrasSoltar", () => {
  it("pregunta: su asa y, si quedó oculta, el botón de la sección destino", () => {
    expect(focoTrasSoltar(f, idArrastre.pregunta("b"))).toEqual(["btn-mover-b", "btn-plegar-s2"]);
  });
  it("sección: su asa", () => {
    expect(focoTrasSoltar(f, idArrastre.seccion("s1"))).toEqual(["btn-mover-s1"]);
  });
});
