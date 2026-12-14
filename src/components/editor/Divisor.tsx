"use client";

import type { KeyboardEvent, PointerEvent } from "react";

const PASO = 32;

export const limitarAncho = (px: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(px)));

/**
 * Barra vertical entre el panel de secciones y la vista previa: se arrastra
 * con el mouse (o el dedo) o, con el foco en ella, con las flechas,
 * Inicio y Fin. Solo se muestra en pantallas anchas.
 */
export function Divisor({
  ancho,
  min,
  max,
  alCambiar,
}: {
  ancho: number;
  min: number;
  max: number;
  alCambiar: (ancho: number) => void;
}) {
  function teclado(e: KeyboardEvent) {
    const nuevo =
      e.key === "ArrowRight"
        ? ancho + PASO
        : e.key === "ArrowLeft"
          ? ancho - PASO
          : e.key === "Home"
            ? min
            : e.key === "End"
              ? max
              : null;
    if (nuevo === null) return;
    e.preventDefault();
    alCambiar(limitarAncho(nuevo, min, max));
  }

  function arrastrar(e: PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const barra = e.currentTarget;
    barra.setPointerCapture(e.pointerId);
    const inicioX = e.clientX;
    const inicioAncho = ancho;
    const mover = (ev: globalThis.PointerEvent) =>
      alCambiar(limitarAncho(inicioAncho + ev.clientX - inicioX, min, max));
    const soltar = () => {
      barra.removeEventListener("pointermove", mover);
      barra.removeEventListener("pointerup", soltar);
      barra.removeEventListener("pointercancel", soltar);
    };
    barra.addEventListener("pointermove", mover);
    barra.addEventListener("pointerup", soltar);
    barra.addEventListener("pointercancel", soltar);
  }

  return (
    <div
      role="separator"
      aria-label="Ajustar ancho del panel de secciones"
      aria-orientation="vertical"
      aria-valuenow={ancho}
      aria-valuemin={min}
      aria-valuemax={max}
      title="Arrastra para ajustar el ancho (o usa las flechas)"
      tabIndex={0}
      onKeyDown={teclado}
      onPointerDown={arrastrar}
      className={
        "group hidden w-3 cursor-col-resize touch-none justify-center lg:flex " +
        "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-foco"
      }
    >
      <span
        aria-hidden="true"
        className="h-full w-px bg-borde-suave group-hover:w-1 group-hover:bg-decorativo group-focus-visible:w-1 group-focus-visible:bg-texto"
      />
    </div>
  );
}
