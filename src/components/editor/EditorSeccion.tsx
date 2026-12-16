"use client";

import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import {
  IconoChevron,
  IconoFlechaAbajo,
  IconoFlechaArriba,
  IconoLapiz,
  IconoMas,
  IconoOjo,
  IconoOjoTachado,
  IconoPapelera,
  Insignia,
} from "@/components/ui";
import { preguntasEnOrden } from "@/lib/template/condiciones";
import type { Direccion } from "@/lib/template/operaciones";
import type { Formulario, Pregunta, Seccion } from "@/lib/template/schema";
import { idArrastre } from "./arrastre";
import { Asa } from "./Asa";
import { BotonAgregar, BotonIcono } from "./botones";
import { CampoNombre } from "./CampoNombre";
import { idBoton, TarjetaPregunta } from "./TarjetaPregunta";

export type Edicion =
  { tipo: "nueva"; seccionId: string } | { tipo: "editar"; preguntaId: string };

export interface AccionesSeccion {
  empezarRenombrar: (seccionId: string) => void;
  terminarRenombrar: (seccionId: string, nombre?: string) => void;
  moverSeccion: (seccionId: string, direccion: Direccion) => void;
  eliminarSeccion: (seccion: Seccion) => void;
  /** Oculta la sección (sin borrarla) o la vuelve a mostrar. */
  ocultarSeccion: (seccion: Seccion) => void;
  abrirNueva: (seccionId: string) => void;
  abrirEdicion: (preguntaId: string) => void;
  moverPregunta: (pregunta: Pregunta, direccion: Direccion) => void;
  eliminarPregunta: (pregunta: Pregunta) => void;
}

export interface EditorSeccionProps {
  formulario: Formulario;
  seccion: Seccion;
  indice: number;
  renombrando: boolean;
  /** Si la sección empieza desplegada (la primera, o una recién creada). */
  abiertaInicial: boolean;
  acciones: AccionesSeccion;
}

export function EditorSeccion({
  formulario,
  seccion,
  indice,
  renombrando,
  abiertaInicial,
  acciones,
}: EditorSeccionProps) {
  const [abierta, setAbierta] = useState(abiertaInicial);
  const total = formulario.secciones.length;
  const nombre = `«${seccion.titulo}»`;
  const idTitulo = `titulo-seccion-${seccion.id}`;
  const idPanel = `panel-seccion-${seccion.id}`;
  const textos = new Map(
    preguntasEnOrden(formulario).map((p) => [p.id, p.texto]),
  );
  const n = seccion.preguntas.length;
  const alternar = () => setAbierta((a) => !a);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
    active,
  } = useSortable({
    id: idArrastre.seccion(seccion.id),
    // Sin preguntas a la vista: se puede soltar una pregunta sobre la sección.
    data: { sinPreguntas: !abierta || n === 0 },
    attributes: { roleDescription: "elemento que se puede mover" },
  });

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-labelledby={idTitulo}
      className={
        "rounded-[10px] border border-borde-medio bg-superficie shadow-xs " +
        (isDragging ? "relative z-10 shadow-lg" : "") +
        // Una pregunta sobre la sección (plegada o vacía) irá al final de ella.
        (isOver && String(active?.id).startsWith("p:")
          ? " outline-2 outline-primario"
          : "")
      }
    >
      <div
        data-recorrido={indice === 0 ? "seccion" : undefined}
        className="group flex items-center gap-1 py-2 pr-2 pl-1"
      >
        <Asa
          id={idBoton("mover", seccion.id)}
          etiqueta={`Mover sección ${nombre}`}
          attributes={attributes}
          listeners={listeners}
        />
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            id={idBoton("plegar", seccion.id)}
            aria-expanded={abierta}
            aria-controls={idPanel}
            onClick={alternar}
            className={
              "flex min-h-11 w-full items-center gap-2.5 rounded-lg text-left " +
              "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
            }
          >
            <span
              id={idTitulo}
              className={`text-lg font-semibold ${seccion.oculta ? "text-texto-suave" : "text-texto"}`}
            >
              {seccion.titulo}
            </span>
            {seccion.oculta && <Insignia variante="contorno">Oculta</Insignia>}
            <span
              aria-hidden="true"
              className="rounded-full border border-borde-suave bg-fondo-vista px-2 py-0.5 text-sm text-texto-suave"
            >
              {n}
            </span>
            <span className="sr-only">{` (${n} ${n === 1 ? "pregunta" : "preguntas"})`}</span>
            <IconoChevron
              className={`ml-auto size-5 shrink-0 text-texto-suave transition-transform ${abierta ? "rotate-180" : ""}`}
            />
          </button>
        </h2>
        <BotonIcono
          id={idBoton("nombre", seccion.id)}
          aria-label={`Cambiar nombre de la sección ${nombre}`}
          onClick={() => acciones.empezarRenombrar(seccion.id)}
        >
          <IconoLapiz />
        </BotonIcono>
        {/* Flechas: alternativa al arrastre, visibles al pasar el mouse o con el teclado. */}
        <span className="hidden group-focus-within:contents group-hover:contents">
          <BotonIcono
            id={idBoton("subir", seccion.id)}
            aria-label={`Subir la sección ${nombre}`}
            disabled={indice === 0}
            onClick={() => acciones.moverSeccion(seccion.id, "arriba")}
          >
            <IconoFlechaArriba />
          </BotonIcono>
          <BotonIcono
            id={idBoton("bajar", seccion.id)}
            aria-label={`Bajar la sección ${nombre}`}
            disabled={indice === total - 1}
            onClick={() => acciones.moverSeccion(seccion.id, "abajo")}
          >
            <IconoFlechaAbajo />
          </BotonIcono>
        </span>
        <BotonIcono
          id={idBoton("ocultar", seccion.id)}
          aria-label={
            seccion.oculta ? `Mostrar sección ${nombre}` : `Ocultar sección ${nombre}`
          }
          onClick={() => acciones.ocultarSeccion(seccion)}
        >
          {seccion.oculta ? <IconoOjo /> : <IconoOjoTachado />}
        </BotonIcono>
        <BotonIcono
          peligro
          aria-label={`Eliminar sección ${nombre}`}
          onClick={() => acciones.eliminarSeccion(seccion)}
        >
          <IconoPapelera />
        </BotonIcono>
      </div>

      {seccion.oculta && (
        <p className="px-4 pb-3 text-base text-texto-suave">
          Esta sección está oculta: se conserva aquí, pero no aparece en la vista
          previa ni en el formulario que descargues.
        </p>
      )}

      {renombrando && (
        <div className="px-4 pb-4">
          <CampoNombre
            label="Nombre de la sección"
            inicial={seccion.titulo}
            mensajeVacio="Escribe el título de la sección."
            alGuardar={(nuevo) => acciones.terminarRenombrar(seccion.id, nuevo)}
            alCancelar={() => acciones.terminarRenombrar(seccion.id)}
          />
        </div>
      )}

      <div
        id={idPanel}
        hidden={!abierta}
        className="flex flex-col gap-2 px-3 pb-4"
      >
        {abierta && (
          <>
            {n === 0 ? (
              <p className="px-2 text-base text-texto-suave">
                Esta sección todavía no tiene preguntas.
              </p>
            ) : (
              <SortableContext
                items={seccion.preguntas.map((p) => idArrastre.pregunta(p.id))}
                strategy={verticalListSortingStrategy}
              >
                <ol className="flex flex-col">
                  {seccion.preguntas.map((p, j) => (
                    <TarjetaPregunta
                      key={p.id}
                      pregunta={p}
                      textoOrigen={
                        p.condicion && textos.get(p.condicion.preguntaId)
                      }
                      esPrimera={j === 0}
                      esUltima={j === n - 1}
                      alEditar={() => acciones.abrirEdicion(p.id)}
                      alMover={(d) => acciones.moverPregunta(p, d)}
                      alEliminar={() => acciones.eliminarPregunta(p)}
                    />
                  ))}
                </ol>
              </SortableContext>
            )}
            <BotonAgregar
              id={idBoton("agregar", seccion.id)}
              data-recorrido={indice === 0 ? "agregar-pregunta" : undefined}
              aria-label={`Agregar pregunta a ${nombre}`}
              onClick={() => acciones.abrirNueva(seccion.id)}
            >
              <IconoMas />
              Agregar pregunta
            </BotonAgregar>
          </>
        )}
      </div>
    </section>
  );
}
