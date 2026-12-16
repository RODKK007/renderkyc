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
  lado: "abajo" | "arriba" | "derecha" | "izquierda" | "encima" | "centro";
}

export const MARGEN = 16;
const SEPARACION = 12;

const limitar = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, Math.max(min, max)));

/**
 * Dónde poner la tarjeta del recorrido: debajo del elemento si cabe, si no
 * arriba, si no al lado (por ejemplo, un celular en horizontal), y si nada de
 * eso cabe, abajo de la ventana por encima de él. Nunca se sale de la ventana.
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
  // Al lado, solo si el elemento cabe entero en la ventana (si no, la tarjeta
  // quedaría junto a una parte que ni siquiera se ve).
  if (rect.height <= ventana.alto - 2 * MARGEN) {
    const top = limitar(rect.top + rect.height / 2 - tarjeta.alto / 2, MARGEN, maxTop);
    const derecha = rect.left + rect.width + SEPARACION;
    if (derecha + tarjeta.ancho <= ventana.ancho - MARGEN) {
      return { top, left: derecha, lado: "derecha" };
    }
    const izquierda = rect.left - SEPARACION - tarjeta.ancho;
    if (izquierda >= MARGEN) {
      return { top, left: izquierda, lado: "izquierda" };
    }
  }
  return { top: Math.max(MARGEN, maxTop), left, lado: "encima" };
}

export interface PlanDesplazamiento {
  /** Cómo llevar el elemento a la vista (como `scrollIntoView`). */
  bloque: "center" | "start" | "end";
  /** Espacio que debe quedar entre el borde de la ventana y el elemento. */
  margen: number;
}

export interface OpcionesDesplazamiento {
  /** Alto de lo que tapa la parte de arriba de la ventana (barra fija). */
  tapadoArriba?: number;
  /** Cuánto se puede desplazar la página hacia arriba (negativo) y hacia abajo. */
  minDelta?: number;
  maxDelta?: number;
}

/**
 * Cómo desplazar la página para que el elemento señalado y la tarjeta se vean
 * juntos, sin que la tarjeta ni la barra superior tapen el elemento. En
 * pantallas grandes basta con centrarlo (como antes); en el celular el
 * elemento sube justo debajo de la barra y la tarjeta queda debajo, o, si la
 * página no da para eso, baja al fondo y la tarjeta queda arriba.
 */
export function planDesplazamiento(
  rect: Rect,
  tarjeta: Tamano,
  ventana: Tamano,
  { tapadoArriba = 0, minDelta = -Infinity, maxDelta = Infinity }: OpcionesDesplazamiento = {},
): PlanDesplazamiento {
  const arribaLibre = tapadoArriba + MARGEN;
  const sinTapar = (top: number, bloque: PlanDesplazamiento["bloque"]) => {
    const delta = limitar(rect.top - top, minDelta, maxDelta);
    const final = { ...rect, top: rect.top - delta };
    const { lado } = posicionarTarjeta(final, tarjeta, ventana);
    return final.top >= tapadoArriba && lado !== "encima" && lado !== "centro" ? bloque : null;
  };

  const centro = sinTapar((ventana.alto - rect.height) / 2, "center");
  if (centro) return { bloque: centro, margen: 0 };
  if (sinTapar(arribaLibre, "start")) return { bloque: "start", margen: arribaLibre };
  if (sinTapar(ventana.alto - MARGEN - rect.height, "end")) return { bloque: "end", margen: MARGEN };
  // No hay forma de que se vean los dos enteros: mostrar el elemento desde
  // su borde de arriba, justo debajo de la barra.
  return { bloque: "start", margen: arribaLibre };
}
