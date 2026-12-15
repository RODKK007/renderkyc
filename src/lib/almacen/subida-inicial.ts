import type { AlmacenFormularios } from "./formularios";

/** Marca, en este navegador, que ya se hizo la subida a la cuenta. */
export const CLAVE_SUBIDA = "renderkyc:subida-a-la-cuenta";

/**
 * Envuelve el almacén de la cuenta (Supabase) para que, la primera vez que se
 * usa en este navegador, suba los formularios que estaban guardados solo
 * aquí, si la cuenta todavía no tiene ninguno. No borra los del navegador.
 * Si la subida falla, la app sigue con lo que hay en la cuenta y se vuelve a
 * intentar la próxima vez (guardar el mismo formulario dos veces no duplica).
 */
export function conSubidaInicial(
  cuenta: AlmacenFormularios,
  navegador: AlmacenFormularios,
  marcas: Storage,
): AlmacenFormularios {
  let preparado: Promise<void> | undefined;

  async function subir() {
    if (marcas.getItem(CLAVE_SUBIDA)) return;
    try {
      if ((await cuenta.listar()).length === 0) {
        for (const f of await navegador.listar()) await cuenta.guardar(f);
      }
      marcas.setItem(CLAVE_SUBIDA, "1");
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
