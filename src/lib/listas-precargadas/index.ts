import type { ListaPredefinida, Pregunta } from "@/lib/template/schema";
import { ORIGENES_FONDOS } from "./origen-fondos";
import { PAISES } from "./pais";
import { TIPOS_IDENTIFICACION } from "./tipo-identificacion";

/** Listas maestras: fuente única, resueltas al mostrar el formulario. */
export const LISTAS: Record<ListaPredefinida, readonly string[]> = {
  pais: PAISES,
  tipo_identificacion: TIPOS_IDENTIFICACION,
  origen_fondos: ORIGENES_FONDOS,
};

/** Nombre de cada lista tal como lo ve el usuario. */
export const NOMBRES_LISTAS: Record<ListaPredefinida, string> = {
  pais: "País",
  tipo_identificacion: "Tipo de identificación",
  origen_fondos: "Origen de fondos",
};

/** Respuestas posibles de una pregunta de Sí/No (también usadas en condiciones). */
export const RESPUESTAS_SI_NO = ["Sí", "No"] as const;

/** Texto de la opción libre de las listas con `permiteOtra`. */
export const OPCION_OTRA = "Otra, especifique";

/**
 * Opciones que se muestran para una pregunta: la lista preparada si la hay,
 * las opciones escritas a mano si no, Sí/No para preguntas de Sí o No, y
 * nada para los demás tipos.
 */
export function opcionesDePregunta(p: Pregunta): readonly string[] {
  if (p.tipo === "si_no") return RESPUESTAS_SI_NO;
  if (p.tipo !== "lista_opciones") return [];
  if (p.listaPredefinida) return LISTAS[p.listaPredefinida];
  return p.opciones ?? [];
}
