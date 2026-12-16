"use client";

import { useId, type InputHTMLAttributes } from "react";

export interface OpcionTarjetaProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

/** Opción de radio con forma de tarjeta (toda la tarjeta es clicable). */
export function OpcionTarjeta({ label, id, className = "", ...props }: OpcionTarjetaProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  return (
    <label
      htmlFor={idCampo}
      className={
        "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-borde-suave " +
        "bg-superficie px-4 py-2 text-base text-texto transition-colors hover:border-borde " +
        "has-checked:border-primario has-checked:bg-fondo-vista has-checked:font-semibold " +
        "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-foco " +
        className
      }
    >
      <input
        id={idCampo}
        type="radio"
        className="size-5 shrink-0 cursor-pointer accent-primario focus-visible:outline-none"
        {...props}
      />
      {label}
    </label>
  );
}
