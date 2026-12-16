"use client";

import { useState } from "react";
import type { NombreRecorrido } from "@/lib/recorrido/pasos";
import { marcarRecorridoVisto, recorridoVisto } from "@/lib/recorrido/visto";

/**
 * Cuándo se muestra un recorrido: solo, la primera vez que la pantalla está
 * lista (si `automatico`), y siempre que se pida con «Ver recorrido».
 */
export function useRecorrido(
  nombre: NombreRecorrido,
  { automatico, listo }: { automatico: boolean; listo: boolean },
) {
  const [estado, setEstado] = useState<"auto" | "abierto" | "cerrado">("auto");
  // Se mira el navegador solo con la pantalla lista: en el servidor no lo está.
  const abierto =
    estado === "abierto" ||
    (estado === "auto" && automatico && listo && !recorridoVisto(nombre));

  return {
    abierto,
    iniciar: () => setEstado("abierto"),
    cerrar: () => {
      marcarRecorridoVisto(nombre);
      setEstado("cerrado");
    },
  };
}
