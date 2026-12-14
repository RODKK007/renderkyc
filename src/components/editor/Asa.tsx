"use client";

import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { IconoAsa } from "@/components/ui";
import { BotonIcono } from "./botones";

/** Asa ⠿ para arrastrar; con teclado: barra espaciadora/Enter, flechas, Escape. */
export function Asa({
  id,
  etiqueta,
  attributes,
  listeners,
}: {
  id: string;
  etiqueta: string;
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
}) {
  return (
    <BotonIcono
      id={id}
      aria-label={etiqueta}
      className="cursor-grab touch-none active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <IconoAsa className="size-5" />
    </BotonIcono>
  );
}
