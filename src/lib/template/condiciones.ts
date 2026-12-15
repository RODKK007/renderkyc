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

/**
 * El formulario tal como se entrega (vista previa, HTML y PDF): sin las
 * secciones ocultas ni las preguntas que dependen de una pregunta que quedó
 * fuera, porque nunca se podrían activar. Sin secciones ocultas devuelve el
 * mismo objeto.
 */
export function formularioParaEntregar(f: Formulario): Formulario {
  if (!f.secciones.some((s) => s.oculta)) return f;
  const incluidas = new Set<string>();
  const secciones = f.secciones
    .filter((s) => !s.oculta)
    .map((s) => ({
      ...s,
      preguntas: s.preguntas.filter((p) => {
        if (p.condicion && !incluidas.has(p.condicion.preguntaId)) return false;
        incluidas.add(p.id);
        return true;
      }),
    }));
  return { ...f, secciones };
}

/**
 * Preguntas de otras secciones cuya condición apunta a una pregunta de esta
 * sección: si la sección se elimina, dejan de depender y se muestran siempre.
 */
export function dependientesFueraDeSeccion(f: Formulario, seccionId: string): Pregunta[] {
  const seccion = f.secciones.find((s) => s.id === seccionId);
  if (!seccion) return [];
  const propias = new Set(seccion.preguntas.map((p) => p.id));
  return f.secciones
    .filter((s) => s.id !== seccionId)
    .flatMap((s) => s.preguntas)
    .filter((p) => p.condicion && propias.has(p.condicion.preguntaId));
}
