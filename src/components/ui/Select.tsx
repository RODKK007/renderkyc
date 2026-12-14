"use client";

import { useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { AyudaYError, clasesCampo, descripcionCampo } from "./campo";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  ayuda?: ReactNode;
  error?: string;
}

export function Select({
  label,
  ayuda,
  error,
  id,
  className = "",
  children,
  "aria-describedby": propia,
  ...props
}: SelectProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const { idAyuda, idError, describedBy } = descripcionCampo(idCampo, { propia, ayuda, error });

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-base font-semibold text-texto">
        {label}
      </label>
      <select
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${clasesCampo(Boolean(error))} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      <AyudaYError idAyuda={idAyuda} idError={idError} ayuda={ayuda} error={error} />
    </div>
  );
}
