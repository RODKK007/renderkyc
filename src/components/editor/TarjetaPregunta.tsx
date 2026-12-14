"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  IconoCerrar,
  IconoFlechaAbajo,
  IconoFlechaArriba,
  IconoLapiz,
  Insignia,
} from "@/components/ui";
import { describirPregunta } from "@/lib/template/etiquetas";
import type { Direccion } from "@/lib/template/operaciones";
import type { Pregunta } from "@/lib/template/schema";
import { idArrastre } from "./arrastre";
import { Asa } from "./Asa";
import { BotonIcono } from "./botones";

export interface TarjetaPreguntaProps {
  pregunta: Pregunta;
  /** Texto de la pregunta de la que depende, si tiene condición. */
  textoOrigen?: string;
  esPrimera: boolean;
  esUltima: boolean;
  alEditar: () => void;
  alMover: (direccion: Direccion) => void;
  alEliminar: () => void;
}

export const idBoton = (accion: string, id: string) => `btn-${accion}-${id}`;

const recortar = (t: string, max = 28) =>
  t.length > max ? `${t.slice(0, max - 1)}…` : t;

export function TarjetaPregunta({
  pregunta: p,
  textoOrigen,
  esPrimera,
  esUltima,
  alEditar,
  alMover,
  alEliminar,
}: TarjetaPreguntaProps) {
  const nombre = `«${p.texto}»`;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
    isSorting,
    active,
  } = useSortable({
    id: idArrastre.pregunta(p.id),
    attributes: { roleDescription: "elemento que se puede mover" },
  });
  const condicion =
    p.condicion &&
    `Se muestra si «${textoOrigen ?? "otra pregunta"}» es «${p.condicion.valorEsperado}»`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={
        "group grid grid-cols-[auto_1fr_auto] gap-x-1 rounded-lg py-2 pr-1 hover:bg-fondo-vista " +
        (isDragging
          ? "relative z-10 bg-superficie shadow-lg ring-1 ring-borde-medio"
          : "") +
        // Llega una pregunta de otra sección: línea donde quedará (antes de esta).
        (isOver && active && !isSorting
          ? "shadow-[inset_0_3px_0_0_var(--color-primario)]"
          : "")
      }
    >
      <Asa
        id={idBoton("mover", p.id)}
        etiqueta={`Mover ${nombre}`}
        attributes={attributes}
        listeners={listeners}
      />
      <p className="min-w-0 self-center py-1.5 text-base text-texto">
        {p.texto}
      </p>
      {/* Las insignias usan todo el ancho (debajo del texto y los botones) para
          no aplastarse en una burbuja alta cuando el texto es largo. */}
      <div className="col-span-2 col-start-2 row-start-2 flex flex-wrap gap-1.5 pb-1">
        <Insignia>{describirPregunta(p)}</Insignia>
        <Insignia>{p.obligatoria ? "Obligatoria" : "Opcional"}</Insignia>
        {condicion && (
          <Insignia variante="contorno" title={condicion}>
            <span aria-hidden="true">
              {`Si ${recortar(textoOrigen ?? "otra pregunta")} = ${p.condicion!.valorEsperado}`}
            </span>
            <span className="sr-only">{condicion}</span>
          </Insignia>
        )}
      </div>
      <div className="col-start-3 row-start-1 flex shrink-0 items-start justify-end">
        <BotonIcono
          id={idBoton("editar", p.id)}
          aria-label={`Editar ${nombre}`}
          onClick={alEditar}
        >
          <IconoLapiz />
        </BotonIcono>
        {/* Las flechas (alternativa al arrastre) aparecen al pasar el mouse o
            al llegar con el teclado, para dejar ancho al texto. */}
        <span className="hidden group-focus-within:contents group-hover:contents">
          <BotonIcono
            id={idBoton("subir", p.id)}
            aria-label={`Subir ${nombre}`}
            disabled={esPrimera}
            onClick={() => alMover("arriba")}
          >
            <IconoFlechaArriba />
          </BotonIcono>
          <BotonIcono
            id={idBoton("bajar", p.id)}
            aria-label={`Bajar ${nombre}`}
            disabled={esUltima}
            onClick={() => alMover("abajo")}
          >
            <IconoFlechaAbajo />
          </BotonIcono>
        </span>
        <BotonIcono
          peligro
          aria-label={`Eliminar ${nombre}`}
          onClick={alEliminar}
        >
          <IconoCerrar />
        </BotonIcono>
      </div>
    </li>
  );
}
