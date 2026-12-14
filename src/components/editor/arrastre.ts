import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
  closestCenter,
  type KeyboardCoordinateGetter,
  pointerWithin,
  type Announcements,
  type CollisionDetection,
  type ScreenReaderInstructions,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import * as op from "@/lib/template/operaciones";
import type { Formulario } from "@/lib/template/schema";

/** Ids de arrastre: "s:" para secciones y "p:" para preguntas. */
export const idArrastre = {
  seccion: (id: string) => `s:${id}`,
  pregunta: (id: string) => `p:${id}`,
};

const leer = (id: UniqueIdentifier) => {
  const texto = String(id);
  return { tipo: texto.slice(0, 2), id: texto.slice(2) };
};

/**
 * Adónde va el foco al soltar (en orden de preferencia): el asa del elemento
 * movido; si quedó oculta (sección destino plegada), el botón de esa sección.
 */
export function focoTrasSoltar(f: Formulario, activo: UniqueIdentifier): string[] {
  const { tipo, id } = leer(activo);
  if (tipo === "s:") return [`btn-mover-${id}`];
  const destino = f.secciones.find((s) => s.preguntas.some((p) => p.id === id));
  return destino ? [`btn-mover-${id}`, `btn-plegar-${destino.id}`] : [`btn-mover-${id}`];
}

/**
 * Traduce un arrastre terminado (qué se movió y sobre qué se soltó) en la
 * operación del editor. null si no hay nada que hacer.
 */
export function resolverArrastre(
  f: Formulario,
  activo: UniqueIdentifier,
  sobre: UniqueIdentifier | null | undefined,
): op.Resultado | null {
  if (sobre == null || sobre === activo) return null;
  const a = leer(activo);
  const s = leer(sobre);
  const seccionDe = (preguntaId: string) =>
    f.secciones.find((sec) => sec.preguntas.some((p) => p.id === preguntaId));

  if (a.tipo === "s:") {
    const destino = s.tipo === "s:" ? s.id : seccionDe(s.id)?.id;
    if (!destino || destino === a.id) return null;
    return op.moverSeccionA(f, a.id, f.secciones.findIndex((sec) => sec.id === destino));
  }

  if (s.tipo === "s:") return op.moverPreguntaA(f, a.id, s.id, Number.MAX_SAFE_INTEGER);
  const destino = seccionDe(s.id);
  if (!destino) return null;
  return op.moverPreguntaA(f, a.id, destino.id, destino.preguntas.findIndex((p) => p.id === s.id));
}

/**
 * Las secciones solo se sueltan sobre secciones. Las preguntas, sobre
 * preguntas; o sobre una sección (plegada o vacía) para ir al final.
 */
export const deteccionColisiones: CollisionDetection = (args) => {
  const de = (prefijo: string) => ({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => String(c.id).startsWith(prefijo)),
  });
  if (leer(args.active.id).tipo === "s:") return closestCenter(de("s:"));
  const preguntas = pointerWithin(de("p:"));
  if (preguntas.length > 0) return preguntas;
  const secciones = pointerWithin(de("s:"));
  if (secciones.length > 0) return secciones;
  // Teclado (sin puntero): preguntas, más las secciones sin preguntas a la
  // vista (plegadas o vacías), para poder llevar una pregunta allí.
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (c) => String(c.id).startsWith("p:") || Boolean(c.data.current?.sinPreguntas),
    ),
  });
};

/**
 * Coordenadas del teclado: al mover una sección solo se consideran otras
 * secciones (si no, la flecha avanzaría pregunta por pregunta).
 */
export const coordenadasTeclado: KeyboardCoordinateGetter = (evento, args) => {
  if (leer(args.active).tipo !== "s:") return sortableKeyboardCoordinates(evento, args);
  const todos = args.context.droppableContainers;
  const soloSecciones = {
    get: (id: UniqueIdentifier) => todos.get(id),
    getEnabled: () => todos.getEnabled().filter((c) => String(c.id).startsWith("s:")),
  } as typeof todos;
  return sortableKeyboardCoordinates(evento, {
    ...args,
    context: { ...args.context, droppableContainers: soloSecciones },
  });
};

export const instrucciones: ScreenReaderInstructions = {
  draggable:
    "Para mover, presiona la barra espaciadora o Enter. Usa las flechas arriba y abajo " +
    "para cambiar la posición, y la barra espaciadora o Enter para soltar. Escape cancela.",
};

/** Mensajes para lectores de pantalla, en español y con nombres reales. */
export function anuncios(nombre: (id: UniqueIdentifier) => string): Announcements {
  return {
    onDragStart: ({ active }) => `Tomaste ${nombre(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${nombre(active.id)} está sobre ${nombre(over.id)}.` : `${nombre(active.id)} no está sobre ningún lugar.`,
    onDragEnd: ({ active, over }) =>
      over ? `Soltaste ${nombre(active.id)} sobre ${nombre(over.id)}.` : `Soltaste ${nombre(active.id)}.`,
    onDragCancel: ({ active }) => `Se canceló. ${nombre(active.id)} quedó donde estaba.`,
  };
}

/** Nombre legible de un id de arrastre. */
export function nombreArrastre(f: Formulario, id: UniqueIdentifier): string {
  const { tipo, id: real } = leer(id);
  if (tipo === "s:") return `la sección «${f.secciones.find((s) => s.id === real)?.titulo ?? ""}»`;
  for (const s of f.secciones) {
    const p = s.preguntas.find((q) => q.id === real);
    if (p) return `la pregunta «${p.texto}»`;
  }
  return "un elemento";
}
