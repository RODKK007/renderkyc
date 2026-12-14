import type { ButtonHTMLAttributes } from "react";

/** Botón de icono (44×44) con nombre accesible obligatorio. */
export function BotonIcono({
  className = "",
  peligro = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string; peligro?: boolean }) {
  return (
    <button
      type="button"
      title={props["aria-label"]}
      className={
        "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-texto-suave " +
        "hover:bg-gris-claro hover:text-texto disabled:cursor-not-allowed disabled:opacity-40 " +
        "disabled:hover:bg-transparent " +
        "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-foco " +
        (peligro ? "hover:text-peligro " : "") +
        className
      }
      {...props}
    />
  );
}

/** Botón ancho con borde discontinuo ("+ Agregar …"). */
export function BotonAgregar({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={
        "flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed " +
        "border-borde bg-superficie px-4 text-base text-texto-suave hover:bg-fondo-vista hover:text-texto " +
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco " +
        className
      }
      {...props}
    />
  );
}
