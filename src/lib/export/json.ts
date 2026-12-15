import { generarId as idNuevo } from "@/lib/id";
import { esquemaFormulario, type Formulario } from "@/lib/template/schema";

/**
 * Exportar e importar la plantilla completa como archivo, para compartirla o
 * guardar una versión a mano (ej. «KYC persona natural - dic 2026»). No es un
 * editor de texto: el archivo se descarga y se vuelve a cargar tal cual.
 */

const TIPO = "renderkyc-plantilla";
const VERSION = 1;
/** Una plantilla real pesa unos pocos KB; más de esto no es una plantilla. */
export const MAX_BYTES_PLANTILLA = 2 * 1024 * 1024;

export function exportarPlantilla(
  formulario: Formulario,
  ahora = new Date(),
): string {
  return JSON.stringify(
    {
      tipo: TIPO,
      version: VERSION,
      exportadoEn: ahora.toISOString(),
      formulario,
    },
    null,
    2,
  );
}

export type ResultadoImportacion =
  { ok: true; formulario: Formulario } | { ok: false; error: string };

const NO_ES_PLANTILLA = "El archivo no es una plantilla de RenderKYC.";

/**
 * Lee un archivo de plantilla. Devuelve una copia nueva (otro id y fechas de
 * hoy) para no pisar el formulario original ni chocar con el de otra persona.
 * Los ids de secciones y preguntas se conservan: las condiciones los usan.
 */
export function importarPlantilla(
  texto: string,
  {
    generarId = idNuevo,
    ahora = new Date(),
  }: { generarId?: () => string; ahora?: Date } = {},
): ResultadoImportacion {
  if (texto.length > MAX_BYTES_PLANTILLA) {
    return {
      ok: false,
      error: "El archivo es demasiado grande para ser una plantilla.",
    };
  }
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { ok: false, error: NO_ES_PLANTILLA };
  }
  if (
    !datos ||
    typeof datos !== "object" ||
    (datos as { tipo?: unknown }).tipo !== TIPO
  ) {
    return { ok: false, error: NO_ES_PLANTILLA };
  }
  const { version, formulario } = datos as {
    version?: unknown;
    formulario?: unknown;
  };
  if (typeof version !== "number") return { ok: false, error: NO_ES_PLANTILLA };
  if (version > VERSION) {
    return {
      ok: false,
      error:
        "La plantilla se hizo con una versión más nueva de RenderKYC. Actualiza la app para cargarla.",
    };
  }

  const fecha = ahora.toISOString();
  const r = esquemaFormulario.safeParse(
    formulario && typeof formulario === "object"
      ? {
          ...formulario,
          id: generarId(),
          creadoEn: fecha,
          actualizadoEn: fecha,
        }
      : formulario,
  );
  if (!r.success) {
    // Los mensajes propios del esquema están en español y terminan en punto;
    // los genéricos de Zod no se muestran al usuario.
    const propio = r.error.issues.find((i) => i.message.endsWith("."))?.message;
    return {
      ok: false,
      error: `La plantilla tiene errores y no se cargó: ${propio ?? "faltan datos o no son válidos."}`,
    };
  }
  return { ok: true, formulario: r.data };
}
