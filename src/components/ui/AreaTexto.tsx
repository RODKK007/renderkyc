"use client";

import { useId, type ReactNode, type TextareaHTMLAttributes } from "react";
import { AyudaYError, clasesCampo, descripcionCampo } from "./campo";

export interface AreaTextoProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  ayuda?: ReactNode;
  error?: string;
}

export function AreaTexto({
  label,
  ayuda,
  error,
  id,
  className = "",
  rows = 4,
  "aria-describedby": propia,
  ...props
}: AreaTextoProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const { idAyuda, idError, describedBy } = descripcionCampo(idCampo, { propia, ayuda, error });

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-base font-semibold text-texto">
        {label}
      </label>
      <textarea
        id={idCampo}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${clasesCampo(Boolean(error))} ${className}`.trim()}
        {...props}
      />
      <AyudaYError idAyuda={idAyuda} idError={idError} ayuda={ayuda} error={error} />
    </div>
  );
}
