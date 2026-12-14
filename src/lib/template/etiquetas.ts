import { NOMBRES_LISTAS, OPCION_OTRA } from "@/lib/listas-precargadas";
import type { FormatoTexto, Pregunta, TipoPersona, TipoPregunta } from "./schema";

/** Nombres que ve el usuario: lenguaje simple, sin términos técnicos. */
export const ETIQUETAS_TIPO: Record<TipoPregunta, string> = {
  texto_corto: "Texto corto",
  parrafo: "Párrafo",
  fecha: "Fecha",
  si_no: "Sí o No",
  lista_opciones: "Lista de opciones",
};

export const ETIQUETAS_FORMATO: Record<FormatoTexto, string> = {
  numerico: "Número",
  moneda: "Moneda (B/.)",
  porcentaje: "Porcentaje (%)",
};

export const ETIQUETAS_PERSONA: Record<TipoPersona, string> = {
  natural: "Persona natural",
  juridica: "Persona jurídica",
};

/** Resumen corto del tipo de respuesta, para la tarjeta de la pregunta. */
export function describirPregunta(p: Pregunta): string {
  const partes = [ETIQUETAS_TIPO[p.tipo]];
  if (p.tipo === "texto_corto" && p.formato) partes.push(ETIQUETAS_FORMATO[p.formato]);
  if (p.tipo === "lista_opciones") {
    partes.push(
      p.listaPredefinida
        ? NOMBRES_LISTAS[p.listaPredefinida]
        : `${p.opciones?.length ?? 0} opciones`,
    );
    if (p.permiteOtra) partes.push(`con «${OPCION_OTRA}»`);
  }
  return partes.join(" · ");
}
