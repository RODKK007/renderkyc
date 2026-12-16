"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { PasoRecorrido } from "@/lib/recorrido/pasos";
import { planDesplazamiento, posicionarTarjeta, type Rect } from "@/lib/recorrido/posicion";

export interface RecorridoGuiadoProps {
  /** Nombre corto del recorrido, sobre el título de cada paso. */
  titulo: string;
  pasos: PasoRecorrido[];
  /** Se llama al terminar o saltar el recorrido. */
  alCerrar: () => void;
}

/** Aire alrededor del elemento resaltado. */
const AIRE = 8;
const ATRIBUTO_ACTIVO = "data-recorrido-activo";
// Anillo blanco y negro alrededor del elemento, y el resto de la página oscurecido.
const SOMBRA = "0 0 0 200vmax rgb(0 0 0 / 0.55)";
const SOMBRA_CON_ANILLO = `0 0 0 3px #ffffff, 0 0 0 6px #16181c, ${SOMBRA}`;

const buscar = (destino: string) =>
  document.querySelector<HTMLElement>(`[data-recorrido="${CSS.escape(destino)}"]`);

const esFija = (el: Element) => {
  const { position } = getComputedStyle(el);
  return position === "fixed" || position === "sticky";
};

/** ¿El elemento está dentro de una barra fija? Entonces desplazar no lo mueve. */
function estaEnBarraFija(elemento: HTMLElement) {
  for (let el: Element | null = elemento; el && el !== document.body; el = el.parentElement) {
    if (esFija(el)) return true;
  }
  return false;
}

/** Alto de las barras fijas pegadas arriba (tapan lo que pasa por debajo). */
function altoTapadoArriba() {
  let alto = 0;
  for (const barra of document.querySelectorAll("header")) {
    if (!esFija(barra) || parseFloat(getComputedStyle(barra).top) !== 0) continue;
    alto = Math.max(alto, barra.getBoundingClientRect().height);
  }
  return alto;
}

const conAire = (r: DOMRect): Rect => ({
  top: r.top - AIRE,
  left: r.left - AIRE,
  width: r.width + 2 * AIRE,
  height: r.height + 2 * AIRE,
});

/**
 * Lleva el elemento a la vista dejando espacio para la tarjeta: en pantallas
 * grandes lo centra; en el celular lo sube justo debajo de la barra superior
 * para que la tarjeta quede debajo sin taparlo (ver planDesplazamiento).
 */
function llevarALaVista(elemento: HTMLElement, tarjeta: HTMLElement | null, suave: boolean) {
  const r = elemento.getBoundingClientRect();
  if (estaEnBarraFija(elemento) || !tarjeta || (r.width === 0 && r.height === 0)) {
    elemento.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    return () => {};
  }
  const raiz = document.scrollingElement ?? document.documentElement;
  const plan = planDesplazamiento(
    conAire(r),
    { ancho: tarjeta.offsetWidth, alto: tarjeta.offsetHeight },
    { ancho: window.innerWidth, alto: window.innerHeight },
    {
      tapadoArriba: altoTapadoArriba(),
      minDelta: -raiz.scrollTop,
      maxDelta: raiz.scrollHeight - window.innerHeight - raiz.scrollTop,
    },
  );
  // El margen de desplazamiento dice dónde debe quedar el elemento.
  const { scrollMarginTop, scrollMarginBottom } = elemento.style;
  if (plan.bloque === "start") elemento.style.scrollMarginTop = `${plan.margen + AIRE}px`;
  if (plan.bloque === "end") elemento.style.scrollMarginBottom = `${plan.margen + AIRE}px`;
  elemento.scrollIntoView?.({
    block: plan.bloque,
    inline: "nearest",
    behavior: suave ? "smooth" : "auto",
  });
  return () => Object.assign(elemento.style, { scrollMarginTop, scrollMarginBottom });
}

/**
 * Recorrido guiado: oscurece la página, resalta un elemento por paso y
 * explica qué hace en una tarjeta al lado. Es una ventana modal (el foco no
 * sale de ella), Escape o «Saltar recorrido» la cierran y, al cerrarse, el
 * foco vuelve al botón que la abrió.
 */
export function RecorridoGuiado({ titulo, pasos, alCerrar }: RecorridoGuiadoProps) {
  // Solo los pasos cuyo elemento está en la página. Se miran después de
  // mostrar la pantalla, porque puede aparecer junto con el recorrido.
  const [visibles, setVisibles] = useState<PasoRecorrido[]>([]);
  const [indice, setIndice] = useState(0);
  const refDialogo = useRef<HTMLDialogElement>(null);
  const refTarjeta = useRef<HTMLDivElement>(null);
  const refLuz = useRef<HTMLDivElement>(null);
  const id = useId();

  // Abrir como ventana modal; al cerrar, devolver el foco.
  useLayoutEffect(() => {
    const dialogo = refDialogo.current!;
    const anterior = document.activeElement as HTMLElement | null;
    dialogo.showModal();
    // Qué elementos hay solo se sabe con la página ya armada (pueden aparecer
    // junto con el recorrido); se lee aquí y se pinta antes de que se vea.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisibles(pasos.filter((p) => !p.destino || buscar(p.destino)));
    return () => {
      if (dialogo.open) dialogo.close();
      if (anterior?.isConnected) anterior.focus();
    };
    // Los pasos se leen una sola vez, al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // En cada paso: resaltar el elemento, llevarlo a la vista y colocar la tarjeta.
  const paso = visibles[indice];
  useLayoutEffect(() => {
    const elemento = paso?.destino ? buscar(paso.destino) : null;
    elemento?.setAttribute(ATRIBUTO_ACTIVO, "");
    const reducido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const restaurar = elemento
      ? llevarALaVista(elemento, refTarjeta.current, !reducido)
      : () => {};

    const colocar = () => {
      const tarjeta = refTarjeta.current;
      const luz = refLuz.current;
      if (!tarjeta || !luz) return;
      const r = elemento?.getBoundingClientRect();
      const rect: Rect | null = r && (r.width > 0 || r.height > 0) ? conAire(r) : null;
      const ventana = { ancho: window.innerWidth, alto: window.innerHeight };
      Object.assign(luz.style, {
        top: `${rect ? rect.top : ventana.alto / 2}px`,
        left: `${rect ? rect.left : ventana.ancho / 2}px`,
        width: `${rect?.width ?? 0}px`,
        height: `${rect?.height ?? 0}px`,
        boxShadow: rect ? SOMBRA_CON_ANILLO : SOMBRA,
      });
      const pos = posicionarTarjeta(
        rect,
        { ancho: tarjeta.offsetWidth, alto: tarjeta.offsetHeight },
        ventana,
      );
      Object.assign(tarjeta.style, {
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        visibility: "visible",
      });
      // La primera vez aparece en su lugar; después se desliza de un paso al otro.
      for (const el of [luz, tarjeta]) {
        if (el.dataset.colocado) continue;
        el.dataset.colocado = "si";
        el.style.transition = "none";
        requestAnimationFrame(() => (el.style.transition = ""));
      }
    };

    // Mientras la página se desplaza (o cambia de tamaño), seguir al elemento.
    let cuadro = 0;
    const programar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(colocar);
    };
    colocar();
    window.addEventListener("scroll", programar, true);
    window.addEventListener("resize", programar);
    refTarjeta.current?.querySelector<HTMLElement>("[data-principal]")?.focus();

    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("scroll", programar, true);
      window.removeEventListener("resize", programar);
      elemento?.removeAttribute(ATRIBUTO_ACTIVO);
      restaurar();
    };
  }, [paso]);

  const total = visibles.length;
  const ultimo = indice === total - 1;

  return (
    <dialog
      ref={refDialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          e.stopPropagation();
          alCerrar();
        }
      }}
      className={
        "fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden " +
        "bg-transparent p-0 backdrop:bg-transparent"
      }
    >
      <div
        ref={refLuz}
        aria-hidden="true"
        className="pointer-events-none fixed rounded-xl motion-safe:transition-all motion-safe:duration-300"
      />
      {paso && (
        <div
          ref={refTarjeta}
          style={{ top: 0, left: 0, visibility: "hidden" }}
          className={
            "fixed w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-borde-suave bg-superficie " +
            "p-6 text-texto shadow-2xl motion-safe:transition-[top,left] motion-safe:duration-300 " +
            // En pantallas chicas, más compacta para que quepa junto al elemento,
            // y nunca más alta que la ventana.
            "max-h-[calc(100dvh-2rem)] overflow-y-auto max-sm:p-4 [@media(max-height:30rem)]:p-4"
          }
        >
          <div aria-live="polite" className="flex flex-col gap-2">
            <p className="flex flex-wrap items-center justify-between gap-x-3 text-sm font-medium text-texto-suave">
              <span>{titulo}</span>
              <span>
                Paso {indice + 1} de {total}
              </span>
            </p>
            <h2
              id={`${id}-titulo`}
              className="text-xl font-semibold tracking-tight text-texto max-sm:text-lg"
            >
              {paso.titulo}
            </h2>
            <p id={`${id}-texto`} className="text-base text-texto">
              {paso.texto}
            </p>
          </div>

          <div aria-hidden="true" className="mt-5 flex gap-1.5 max-sm:mt-3">
            {visibles.map((p, j) => (
              <span
                key={p.destino ?? p.titulo}
                className={
                  "h-1.5 rounded-full motion-safe:transition-all " +
                  (j === indice ? "w-6 bg-primario" : "w-1.5 bg-borde-medio")
                }
              />
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 max-sm:mt-4">
            {!ultimo && (
              <button
                type="button"
                onClick={alCerrar}
                className={
                  "-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 text-base text-texto-suave " +
                  "underline-offset-4 hover:text-texto hover:underline " +
                  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
                }
              >
                Saltar recorrido
              </button>
            )}
            <div className="ml-auto flex gap-2">
              {indice > 0 && (
                <Button variante="secundario" onClick={() => setIndice(indice - 1)}>
                  Anterior
                </Button>
              )}
              <Button data-principal onClick={() => (ultimo ? alCerrar() : setIndice(indice + 1))}>
                {ultimo ? "Terminar" : "Siguiente"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
