import type { HTMLAttributes } from "react";

export interface InsigniaProps extends HTMLAttributes<HTMLSpanElement> {
  /** "relleno": fondo gris claro. "contorno": solo borde (p. ej. condiciones). */
  variante?: "relleno" | "contorno";
}

/** Etiqueta pequeña en forma de píldora. */
export function Insignia({ variante = "relleno", className = "", ...props }: InsigniaProps) {
  const estilo =
    variante === "relleno"
      ? "bg-gris-claro text-texto-suave"
      : "border border-borde-suave bg-superficie text-texto-suave";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium ${estilo} ${className}`.trim()}
      {...props}
    />
  );
}
