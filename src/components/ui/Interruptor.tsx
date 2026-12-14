"use client";

import { useId } from "react";

export interface InterruptorProps {
  label: string;
  descripcion?: string;
  activo: boolean;
  alCambiar: (activo: boolean) => void;
  disabled?: boolean;
}

/** Interruptor sí/no (role="switch"). Al ser un botón, Space y Enter lo cambian. */
export function Interruptor({ label, descripcion, activo, alCambiar, disabled }: InterruptorProps) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <div className="flex flex-col">
        <span id={`${id}-label`} className="text-base font-semibold text-texto">
          {label}
        </span>
        {descripcion && (
          <span id={`${id}-desc`} className="text-sm text-texto-suave">
            {descripcion}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-labelledby={`${id}-label`}
        aria-describedby={descripcion ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={() => alCambiar(!activo)}
        className={
          "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors " +
          "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco " +
          "disabled:cursor-not-allowed disabled:opacity-60 " +
          (activo ? "border-primario bg-primario" : "border-borde bg-superficie")
        }
      >
        <span
          aria-hidden="true"
          className={
            "inline-block size-6 rounded-full transition-transform " +
            (activo ? "translate-x-6 bg-white" : "translate-x-0.5 bg-borde")
          }
        />
      </button>
    </div>
  );
}
