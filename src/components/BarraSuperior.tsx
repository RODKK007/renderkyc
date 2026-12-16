import Link from "next/link";
import type { ReactNode } from "react";
import { Marca } from "./Marca";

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
        <div className="flex flex-wrap items-center gap-4">{children}</div>
      </div>
    </header>
  );
}

/** Correo del usuario con su inicial en un círculo (decorativo). */
export function InicialUsuario({ correo }: { correo: string }) {
  return (
    <span className="flex items-center gap-3">
      {correo && <span className="text-base text-texto-suave">{correo}</span>}
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full bg-primario text-base font-semibold text-white"
      >
        {correo.charAt(0).toUpperCase() || "?"}
      </span>
    </span>
  );
}
