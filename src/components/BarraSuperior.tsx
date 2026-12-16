import Link from "next/link";
import type { ReactNode } from "react";
import { Marca } from "./Marca";
import { IconoSalir } from "./ui";

/** Barra superior de las pantallas internas: marca a la izquierda, extras a la derecha. */
export function BarraSuperior({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-borde-suave bg-superficie/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-12">
        <Link
          href="/formularios"
          className="rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-foco"
        >
          <Marca />
        </Link>
        <div className="flex min-w-0 items-center gap-3">{children}</div>
      </div>
    </header>
  );
}

/** Correo del usuario con su inicial en un círculo (decorativo). */
export function InicialUsuario({ correo }: { correo: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      {correo && <span className="min-w-0 truncate text-base text-texto-suave">{correo}</span>}
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primario text-base font-semibold text-white"
      >
        {correo.charAt(0).toUpperCase() || "?"}
      </span>
    </span>
  );
}

/**
 * Botón para cerrar sesión, discreto al lado de la inicial: en el celular es
 * solo un icono (cuadro de 44 px, fácil de tocar); en pantallas anchas suma
 * el texto. Va dentro del formulario que cierra la sesión.
 */
export function BotonCerrarSesion() {
  return (
    <button
      type="submit"
      aria-label="Cerrar sesión"
      title="Cerrar sesión"
      className={
        "inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-[9px] " +
        "border border-borde bg-superficie text-sm font-medium text-texto shadow-xs " +
        "transition-colors hover:bg-gris-claro active:translate-y-px " +
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco " +
        "sm:w-auto sm:px-3"
      }
    >
      <IconoSalir />
      <span className="hidden sm:inline">Cerrar sesión</span>
    </button>
  );
}
