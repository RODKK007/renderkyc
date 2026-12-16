"use client";

import { useId, type ComponentProps } from "react";

export interface InputProps extends ComponentProps<"input"> {
  label: string;
  error?: string;
}

export function Input({
  label,
  error,
  id,
  className = "",
  "aria-describedby": descripcionPropia,
  ...props
}: InputProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const idError = `${idCampo}-error`;
  const descripcion =
    [descripcionPropia, error ? idError : undefined].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-base font-semibold text-texto">
        {label}
      </label>
      <input
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={descripcion}
        className={
          "min-h-11 rounded-lg border bg-superficie px-3.5 py-2 text-base text-texto " +
          "placeholder:text-texto-suave transition-colors " +
          "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-foco " +
          (error ? "border-peligro " : "border-borde hover:border-texto-suave ") +
          className
        }
        {...props}
      />
      {error && (
        <p id={idError} className="text-sm font-medium text-peligro">
          {error}
        </p>
      )}
    </div>
  );
}
