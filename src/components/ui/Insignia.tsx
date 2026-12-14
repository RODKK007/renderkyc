import type { HTMLAttributes } from "react";

export interface InsigniaProps extends HTMLAttributes<HTMLSpanElement> {
  /** "relleno": fondo gris claro. "contorno": solo borde (p. ej. condiciones). */
  variante?: "relleno" | "contorno";
}

/** Etiqueta pequeña en forma de píldora. */
export function Insignia({ variante = "relleno", className = "", ...props }: InsigniaProps) {
  const estilo =
    variante === "relleno"
      ? "border border-borde-suave bg-fondo-vista text-texto-suave" // 4.6:1 (sobre #F3F4F6 sería 4.4:1)
      : "border border-borde-suave bg-superficie text-texto-suave";
  return (
    <span
      className={`inline-flex items-center rounded-2xl px-2.5 py-0.5 leading-snug text-sm font-medium ${estilo} ${className}`.trim()}
      {...props}
    />
  );
}
