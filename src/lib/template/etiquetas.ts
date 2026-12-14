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
    if (p.seleccionMultiple) partes.push("varias respuestas");
  }
  return partes.join(" · ");
}

/**
 * Opciones de "Tipo de pregunta" que ve el usuario (8, como en el diseño de
 * referencia). En el modelo siguen siendo los 5 tipos base: numérico, moneda
 * y porcentaje son "texto_corto" con `formato` (ver CLAUDE.md).
 */
export interface OpcionTipo {
  clave: string;
  etiqueta: string;
  tipo: TipoPregunta;
  formato?: FormatoTexto;
}

export const OPCIONES_TIPO: readonly OpcionTipo[] = [
  { clave: "texto_corto", etiqueta: "Texto corto", tipo: "texto_corto" },
  { clave: "parrafo", etiqueta: "Párrafo", tipo: "parrafo" },
  { clave: "numerico", etiqueta: "Numérico", tipo: "texto_corto", formato: "numerico" },
  { clave: "moneda", etiqueta: "Moneda", tipo: "texto_corto", formato: "moneda" },
  { clave: "porcentaje", etiqueta: "Porcentaje", tipo: "texto_corto", formato: "porcentaje" },
  { clave: "fecha", etiqueta: "Fecha", tipo: "fecha" },
  { clave: "si_no", etiqueta: "Sí o no", tipo: "si_no" },
  { clave: "lista_opciones", etiqueta: "Lista de opciones", tipo: "lista_opciones" },
];

/** Opción que corresponde a un tipo (y formato) guardado. */
export function opcionDePregunta(tipo: TipoPregunta, formato: FormatoTexto | undefined): OpcionTipo {
  const f = tipo === "texto_corto" ? formato : undefined;
  return OPCIONES_TIPO.find((o) => o.tipo === tipo && o.formato === f) ?? OPCIONES_TIPO[0];
}
