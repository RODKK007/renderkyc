"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconoCerrar } from "./iconos";

export interface DialogoProps {
  abierto: boolean;
  titulo: string;
  subtitulo?: string;
  alCerrar: () => void;
  children: ReactNode;
  /** Ancho máximo (clase de Tailwind). */
  ancho?: string;
  /** "alertdialog" para advertencias que piden confirmar algo. */
  rol?: "dialog" | "alertdialog";
  /** Id del texto que describe la ventana (si no hay subtítulo). */
  idDescripcion?: string;
}

const ENFOCABLES = "input, select, textarea, button, [href], [tabindex]:not([tabindex='-1'])";

/**
 * Ventana emergente sobre el `<dialog>` nativo: showModal() deja inerte el
 * resto de la página (el foco no sale) y Escape la cierra. Al cerrarse, el
 * foco vuelve al elemento que la abrió.
 */
export function Dialogo(props: DialogoProps) {
  if (!props.abierto) return null;
  return <DialogoAbierto {...props} />;
}

function DialogoAbierto({
  titulo,
  subtitulo,
  alCerrar,
  children,
  ancho = "max-w-xl",
  rol,
  idDescripcion,
}: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialogo = ref.current!;
    const anterior = document.activeElement as HTMLElement | null;
    dialogo.showModal();
    // Primer campo del contenido (no el botón de cerrar del encabezado).
    const cuerpo = dialogo.querySelector<HTMLElement>("[data-cuerpo]");
    const primero =
      cuerpo?.querySelector<HTMLElement>("[autofocus], [data-autofocus]") ??
      cuerpo?.querySelector<HTMLElement>(ENFOCABLES) ??
      dialogo.querySelector<HTMLElement>(ENFOCABLES);
    primero?.focus();
    return () => {
      if (dialogo.open) dialogo.close();
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      role={rol === "alertdialog" ? "alertdialog" : undefined}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={subtitulo ? `${id}-sub` : idDescripcion}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      onKeyDown={(e) => {
        // Si el contenido ya atendió Escape (p. ej. un formulario), no repetir.
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          e.stopPropagation();
          alCerrar();
        }
      }}
      className={
        `m-auto w-[calc(100%-2rem)] ${ancho} rounded-2xl bg-superficie p-6 text-texto shadow-2xl ` +
        "backdrop:bg-black/40 sm:p-8"
      }
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-titulo`} className="text-2xl font-semibold tracking-tight text-texto">
            {titulo}
          </h2>
          {subtitulo && (
            <p id={`${id}-sub`} className="text-base text-texto-suave">
              {subtitulo}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={alCerrar}
          className={
            "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-texto-suave " +
            "hover:bg-gris-claro hover:text-texto " +
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
          }
        >
          <IconoCerrar className="size-6" />
        </button>
      </div>
      <div data-cuerpo>{children}</div>
    </dialog>
  );
}
