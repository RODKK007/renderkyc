import { OPCION_OTRA, opcionesDePregunta } from "@/lib/listas-precargadas";
import type { Formulario, Pregunta } from "./schema";

/** Todas las preguntas en el orden en que aparecen en el formulario. */
export function preguntasEnOrden(f: Formulario): Pregunta[] {
  return f.secciones.flatMap((s) => s.preguntas);
}

/**
 * Puede otra pregunta depender de esta? Solo Sí/No y listas de una sola
 * respuesta (con varias marcadas no hay una respuesta única que comparar).
 */
export function puedeSerOrigen(p: Pregunta): boolean {
  return p.tipo === "si_no" || (p.tipo === "lista_opciones" && !p.seleccionMultiple);
}

/** Respuestas que pueden activar una condición sobre esta pregunta. */
export function valoresPosibles(p: Pregunta): string[] {
  if (!puedeSerOrigen(p)) return [];
  const valores = [...opcionesDePregunta(p)];
  if (p.tipo === "lista_opciones" && p.permiteOtra) valores.push(OPCION_OTRA);
  return valores;
}

/**
 * Ids de las preguntas visibles para unas respuestas dadas. Una pregunta
 * condicional se muestra si su pregunta de origen está visible y la
 * respuesta coincide (así se ocultan en cadena).
 */
export function preguntasVisibles(
  f: Formulario,
  respuestas: Record<string, string>,
): Set<string> {
  const visibles = new Set<string>();
  for (const p of preguntasEnOrden(f)) {
    const c = p.condicion;
    if (!c || (visibles.has(c.preguntaId) && respuestas[c.preguntaId] === c.valorEsperado)) {
      visibles.add(p.id);
    }
  }
  return visibles;
}

/**
 * Preguntas de las que puede depender una pregunta: las de Sí/No o lista que
 * van antes. Para una pregunta nueva se indica la sección donde se agregará
 * (irá al final de esa sección).
 */
export function origenesPosibles(
  f: Formulario,
  donde: { preguntaId: string } | { seccionId: string },
): Pregunta[] {
  const anteriores: Pregunta[] = [];
  for (const s of f.secciones) {
    for (const p of s.preguntas) {
      if ("preguntaId" in donde && p.id === donde.preguntaId) {
        return anteriores.filter(puedeSerOrigen);
      }
      anteriores.push(p);
    }
    if ("seccionId" in donde && s.id === donde.seccionId) break;
  }
  return anteriores.filter(puedeSerOrigen);
}
