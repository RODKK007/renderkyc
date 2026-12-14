import { esquemaFormulario, type Formulario } from "@/lib/template/schema";

/**
 * Dónde se guardan los formularios. Por ahora en el navegador
 * (localStorage); la rama de persistencia cambiará la implementación por
 * Supabase sin tocar a quien la usa. Por eso la interfaz es asíncrona.
 */
export interface AlmacenFormularios {
  listar(): Promise<Formulario[]>;
  obtener(id: string): Promise<Formulario | null>;
  guardar(formulario: Formulario): Promise<void>;
  eliminar(id: string): Promise<void>;
}

export const CLAVE_ALMACEN = "renderkyc:formularios";

type Guardados = Record<string, Formulario>;

/** Lee lo guardado, validando cada formulario; descarta lo dañado. */
function leer(storage: Storage): Guardados {
  let crudo: unknown;
  try {
    crudo = JSON.parse(storage.getItem(CLAVE_ALMACEN) ?? "{}");
  } catch {
    return {};
  }
  if (!crudo || typeof crudo !== "object") return {};

  const validos: Guardados = {};
  for (const valor of Object.values(crudo)) {
    const r = esquemaFormulario.safeParse(valor);
    if (r.success) validos[r.data.id] = r.data;
  }
  return validos;
}

/**
 * Almacén sobre localStorage. El storage se busca al usarlo (no al crear el
 * almacén), porque en el servidor no existe.
 */
export function crearAlmacenNavegador(storagePropio?: Storage): AlmacenFormularios {
  const storage = () => storagePropio ?? globalThis.localStorage;
  const escribir = (datos: Guardados) =>
    storage().setItem(CLAVE_ALMACEN, JSON.stringify(datos));

  return {
    async listar() {
      return Object.values(leer(storage())).sort((a, b) =>
        b.actualizadoEn.localeCompare(a.actualizadoEn),
      );
    },
    async obtener(id) {
      return leer(storage())[id] ?? null;
    },
    async guardar(formulario) {
      const r = esquemaFormulario.safeParse(formulario);
      if (!r.success) {
        throw new Error("El formulario tiene datos incompletos y no se guardó.");
      }
      escribir({ ...leer(storage()), [r.data.id]: r.data });
    },
    async eliminar(id) {
      const datos = leer(storage());
      delete datos[id];
      escribir(datos);
    },
  };
}

let instancia: AlmacenFormularios | undefined;

/** Almacén compartido por toda la app (misma instancia en cada render). */
export function almacenNavegador(): AlmacenFormularios {
  return (instancia ??= crearAlmacenNavegador());
}
