import type { ButtonHTMLAttributes } from "react";

export type VarianteBoton = "primario" | "secundario" | "peligro" | "peligro-secundario";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
}

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] px-5 py-2 " +
  "text-base font-semibold transition-[color,background-color,border-color,box-shadow,transform] " +
  "active:translate-y-px disabled:active:translate-y-0 " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const estilos: Record<VarianteBoton, string> = {
  primario:
    "bg-primario text-white shadow-sm hover:bg-primario-hover disabled:hover:bg-primario",
  secundario:
    "border border-borde bg-superficie text-texto shadow-xs hover:bg-gris-claro " +
    "disabled:hover:bg-superficie",
  peligro:
    "bg-peligro text-white hover:bg-peligro-hover disabled:hover:bg-peligro",
  "peligro-secundario":
    "border border-peligro bg-superficie text-peligro hover:bg-peligro-claro " +
    "disabled:hover:bg-superficie",
};

/** Clases del botón, para enlaces que deben verse como botones. */
export function clasesBoton(variante: VarianteBoton = "primario") {
  return `${base} ${estilos[variante]}`;
}

export function Button({
  variante = "primario",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${clasesBoton(variante)} ${className}`.trim()}
      {...props}
    />
  );
}
