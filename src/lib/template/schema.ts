import { z } from "zod";
import { puedeSerOrigen, valoresPosibles } from "./condiciones";

/**
 * Modelo de datos único del formulario KYC (ver CLAUDE.md, "Modelo de datos").
 * El editor, la vista previa y las exportaciones leen y escriben esta misma
 * estructura; los tipos de TypeScript salen de estos esquemas.
 *
 * Extensiones futuras (documentadas, sin interfaz en esta entrega):
 * - Grupo de campos repetible (accionistas, beneficiarios finales,
 *   representantes legales): un nuevo tipo "grupo" con `preguntas: Pregunta[]`
 *   y `minimo`/`maximo` de repeticiones.
 * - Carga de archivos: tipo "archivo" con `formatosPermitidos`.
 * - Firma digital dibujada a mano: tipo "firma".
 */

export const TIPOS_PREGUNTA = [
  "texto_corto",
  "parrafo",
  "fecha",
  "si_no",
  "lista_opciones",
] as const;
export const FORMATOS_TEXTO = ["numerico", "moneda", "porcentaje"] as const;
export const LISTAS_PREDEFINIDAS = ["pais", "tipo_identificacion", "origen_fondos"] as const;

export type TipoPregunta = (typeof TIPOS_PREGUNTA)[number];
export type FormatoTexto = (typeof FORMATOS_TEXTO)[number];
export type ListaPredefinida = (typeof LISTAS_PREDEFINIDAS)[number];

const textoObligatorio = (mensaje: string) =>
  z.string().trim().min(1, { error: mensaje });

export const esquemaPregunta = z
  .object({
    id: z.string().min(1),
    texto: textoObligatorio("Escribe el texto de la pregunta."),
    tipo: z.enum(TIPOS_PREGUNTA),
    formato: z.enum(FORMATOS_TEXTO).optional(),
    obligatoria: z.boolean(),
    opciones: z.array(z.string().trim()).optional(),
    listaPredefinida: z.enum(LISTAS_PREDEFINIDAS).optional(),
    permiteOtra: z.boolean().optional(),
    // Lista en la que se pueden marcar varias opciones (casillas cuadradas).
    seleccionMultiple: z.boolean().optional(),
    condicion: z
      .object({
        preguntaId: z.string().min(1),
        valorEsperado: z.string().trim(),
      })
      .optional(),
  })
  .superRefine((p, ctx) => {
    if (p.formato && p.tipo !== "texto_corto") {
      ctx.addIssue({
        code: "custom",
        message: "El formato solo aplica a preguntas de texto corto.",
        path: ["formato"],
      });
    }

    if (p.tipo !== "lista_opciones") {
      if (p.opciones !== undefined || p.listaPredefinida || p.permiteOtra || p.seleccionMultiple) {
        ctx.addIssue({
          code: "custom",
          message: "Las opciones solo aplican a preguntas de lista.",
          path: ["opciones"],
        });
      }
    } else if (p.listaPredefinida) {
      if (p.opciones !== undefined) {
        ctx.addIssue({
          code: "custom",
          message: "Elige una lista ya preparada o escribe las opciones, no las dos cosas.",
          path: ["opciones"],
        });
      }
    } else {
      const opciones = p.opciones ?? [];
      if (opciones.some((o) => o === "")) {
        ctx.addIssue({
          code: "custom",
          message: "Hay opciones vacías en la lista.",
          path: ["opciones"],
        });
      }
      if (opciones.filter((o) => o !== "").length < 2) {
        ctx.addIssue({
          code: "custom",
          message: "La lista necesita al menos 2 opciones.",
          path: ["opciones"],
        });
      }
      const normalizadas = opciones.map((o) => o.toLocaleLowerCase("es"));
      if (new Set(normalizadas).size !== normalizadas.length) {
        ctx.addIssue({
          code: "custom",
          message: "Hay opciones repetidas en la lista.",
          path: ["opciones"],
        });
      }
    }

    if (p.condicion && p.condicion.valorEsperado === "") {
      ctx.addIssue({
        code: "custom",
        message: "Elige la respuesta que muestra esta pregunta.",
        path: ["condicion"],
      });
    }
  });

export const esquemaSeccion = z.object({
  id: z.string().min(1),
  titulo: textoObligatorio("Escribe el título de la sección."),
  // Oculta: se conserva en el editor, pero no sale en la vista previa ni en
  // lo que se descarga (HTML y PDF).
  oculta: z.boolean().optional(),
  preguntas: z.array(esquemaPregunta),
});

export const esquemaFormulario = z
  .object({
    id: z.string().min(1),
    titulo: textoObligatorio("Escribe el nombre del formulario."),
    tipoPersona: z.enum(["natural", "juridica"]),
    secciones: z.array(esquemaSeccion),
    creadoEn: z.iso.datetime(),
    actualizadoEn: z.iso.datetime(),
  })
  .superRefine((f, ctx) => {
    const idsSecciones = new Set<string>();
    f.secciones.forEach((s, i) => {
      if (idsSecciones.has(s.id)) {
        ctx.addIssue({
          code: "custom",
          message: "Hay dos secciones con el mismo identificador.",
          path: ["secciones", i, "id"],
        });
      }
      idsSecciones.add(s.id);
    });

    // Preguntas ya vistas, en el orden del formulario (todas las secciones).
    const anteriores = new Map<string, Pregunta>();
    f.secciones.forEach((s, i) => {
      s.preguntas.forEach((p, j) => {
        const ruta = ["secciones", i, "preguntas", j];
        if (anteriores.has(p.id)) {
          ctx.addIssue({
            code: "custom",
            message: "Hay dos preguntas con el mismo identificador.",
            path: [...ruta, "id"],
          });
        }
        if (p.condicion) {
          const origen = anteriores.get(p.condicion.preguntaId);
          if (!origen) {
            ctx.addIssue({
              code: "custom",
              message: "La pregunta de la que depende debe estar antes en el formulario.",
              path: [...ruta, "condicion"],
            });
          } else if (!puedeSerOrigen(origen)) {
            ctx.addIssue({
              code: "custom",
              message: "Solo puede depender de una pregunta de Sí/No o de lista de una sola respuesta.",
              path: [...ruta, "condicion"],
            });
          } else if (!valoresPosibles(origen).includes(p.condicion.valorEsperado)) {
            ctx.addIssue({
              code: "custom",
              message: "La respuesta elegida no existe en la pregunta de la que depende.",
              path: [...ruta, "condicion"],
            });
          }
        }
        anteriores.set(p.id, p);
      });
    });
  });

export type Pregunta = z.infer<typeof esquemaPregunta>;
export type Seccion = z.infer<typeof esquemaSeccion>;
export type Formulario = z.infer<typeof esquemaFormulario>;
export type TipoPersona = Formulario["tipoPersona"];
