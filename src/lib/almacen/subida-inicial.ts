import { generarId } from "@/lib/id";
import type { AlmacenFormularios } from "./formularios";

/**
 * Marca, en este navegador, el estado de la subida a la cuenta:
 * `subiendo:<usuario>` mientras falten formularios por subir y
 * `hecha:<usuario>` cuando terminó. Guarda el usuario porque los formularios
 * del navegador no tienen dueño: van solo a la primera cuenta que entra.
 */
export const CLAVE_SUBIDA = "renderkyc:subida-a-la-cuenta";

const FORMA_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Envuelve el almacén de la cuenta (Supabase) para que, la primera vez que se
 * usa en este navegador, suba los formularios que estaban guardados solo
 * aquí, si la cuenta todavía no tiene ninguno. No borra los del navegador.
 * Si la subida se corta, la próxima vez se suben los que faltaron (guardar el
 * mismo formulario dos veces no lo duplica).
 */
export function conSubidaInicial(
  cuenta: AlmacenFormularios,
  navegador: AlmacenFormularios,
  marcas: Storage,
  usuarioActual: () => Promise<string | null>,
): AlmacenFormularios {
  let preparado: Promise<void> | undefined;

  async function subir() {
    const usuario = await usuarioActual();
    if (!usuario) return; // Sin sesión no hay cuenta a la que subir.
    const marca = marcas.getItem(CLAVE_SUBIDA);
    // Ya terminó (para esta u otra cuenta) o es de otra cuenta en curso.
    if (marca && marca !== `subiendo:${usuario}`) return;

    try {
      const enCuenta = await cuenta.listar();
      if (!marca) {
        if (enCuenta.length > 0) {
          marcas.setItem(CLAVE_SUBIDA, `hecha:${usuario}`);
          return;
        }
        marcas.setItem(CLAVE_SUBIDA, `subiendo:${usuario}`);
      }
      const ids = new Set(enCuenta.map((f) => f.id));
      let fallas = 0;
      for (const f of await navegador.listar()) {
        if (ids.has(f.id)) continue;
        try {
          // Un identificador de otra versión de la app recibe uno nuevo.
          await cuenta.guardar(FORMA_ID.test(f.id) ? f : { ...f, id: generarId() });
        } catch (error) {
          fallas++;
          console.error("No se pudo subir un formulario del navegador", error);
        }
      }
      if (fallas === 0) marcas.setItem(CLAVE_SUBIDA, `hecha:${usuario}`);
      else preparado = undefined;
    } catch (error) {
      console.error("No se pudieron subir los formularios del navegador", error);
      preparado = undefined;
    }
  }

  const preparar = () => (preparado ??= subir());

  return {
    async listar() {
      await preparar();
      return cuenta.listar();
    },
    async obtener(id) {
      await preparar();
      return cuenta.obtener(id);
    },
    guardar: (f) => cuenta.guardar(f),
    eliminar: (id) => cuenta.eliminar(id),
  };
}
