import type { ButtonHTMLAttributes } from "react";

export type VarianteBoton = "primario" | "secundario" | "peligro";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
}

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-2 " +
  "text-base font-semibold transition-colors " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const estilos: Record<VarianteBoton, string> = {
  primario:
    "bg-primario text-white hover:bg-primario-hover disabled:hover:bg-primario",
  secundario:
    "border-2 border-primario bg-superficie text-primario hover:bg-primario-claro " +
    "disabled:hover:bg-superficie",
  peligro:
    "bg-peligro text-white hover:bg-peligro-hover disabled:hover:bg-peligro",
};

export function Button({
  variante = "primario",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${estilos[variante]} ${className}`.trim()}
      {...props}
    />
  );
}
