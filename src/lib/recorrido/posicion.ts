export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Tamano {
  ancho: number;
  alto: number;
}

export interface Posicion {
  top: number;
  left: number;
  /** Dónde quedó la tarjeta respecto al elemento señalado. */
  lado: "abajo" | "arriba" | "encima" | "centro";
}

export const MARGEN = 16;
const SEPARACION = 12;

const limitar = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, Math.max(min, max)));

/**
 * Dónde poner la tarjeta del recorrido: debajo del elemento si cabe, si no
 * arriba, y si el elemento ocupa casi toda la ventana, abajo de la ventana
 * por encima de él. Nunca se sale de la ventana.
 */
export function posicionarTarjeta(
  rect: Rect | null,
  tarjeta: Tamano,
  ventana: Tamano,
): Posicion {
  const maxLeft = ventana.ancho - tarjeta.ancho - MARGEN;
  const maxTop = ventana.alto - tarjeta.alto - MARGEN;

  if (!rect || (rect.width === 0 && rect.height === 0)) {
    return {
      top: Math.max(MARGEN, (ventana.alto - tarjeta.alto) / 2),
      left: Math.max(MARGEN, (ventana.ancho - tarjeta.ancho) / 2),
      lado: "centro",
    };
  }

  const left = limitar(rect.left + rect.width / 2 - tarjeta.ancho / 2, MARGEN, maxLeft);
  const abajo = rect.top + rect.height + SEPARACION;
  if (abajo + tarjeta.alto <= ventana.alto - MARGEN) {
    return { top: abajo, left, lado: "abajo" };
  }
  const arriba = rect.top - SEPARACION - tarjeta.alto;
  if (arriba >= MARGEN) {
    return { top: arriba, left, lado: "arriba" };
  }
  return { top: Math.max(MARGEN, maxTop), left, lado: "encima" };
}
