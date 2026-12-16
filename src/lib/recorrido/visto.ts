import type { NombreRecorrido } from "./pasos";

const clave = (nombre: NombreRecorrido) => `renderkyc:recorrido:${nombre}`;

/**
 * Si la persona ya vio (o saltó) el recorrido en este navegador. Si el
 * navegador no deja leerlo, se da por visto para no mostrarlo cada vez.
 */
export function recorridoVisto(nombre: NombreRecorrido): boolean {
  try {
    return window.localStorage.getItem(clave(nombre)) !== null;
  } catch {
    return true;
  }
}

export function marcarRecorridoVisto(nombre: NombreRecorrido): void {
  try {
    window.localStorage.setItem(clave(nombre), "1");
  } catch {
    // Sin poder guardarlo, el recorrido puede volver a salir: no es grave.
  }
}
