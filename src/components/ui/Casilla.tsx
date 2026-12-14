"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";

export interface CasillaProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  ayuda?: ReactNode;
}

/** Casilla de verificación con etiqueta clicable de 44px de alto. */
export function Casilla({ label, ayuda, id, className = "", ...props }: CasillaProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const idAyuda = `${idCampo}-ayuda`;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={idCampo}
        className={
          "flex min-h-11 cursor-pointer items-center gap-3 text-base text-texto " +
          "has-disabled:cursor-not-allowed has-disabled:text-texto-suave " +
          className
        }
      >
        <input
          id={idCampo}
          type="checkbox"
          aria-describedby={ayuda ? idAyuda : undefined}
          className={
            "size-6 shrink-0 cursor-pointer accent-primario disabled:cursor-not-allowed " +
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
          }
          {...props}
        />
        {label}
      </label>
      {ayuda && (
        <p id={idAyuda} className="ml-9 text-sm text-texto-suave">
          {ayuda}
        </p>
      )}
    </div>
  );
}
