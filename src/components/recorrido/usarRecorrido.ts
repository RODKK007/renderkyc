"use client";

import { useEffect, useState } from "react";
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
  const arrancaSolo = estado === "auto" && automatico && listo && !recorridoVisto(nombre);

  // Se da por visto en cuanto sale solo, no al cerrarlo: así no se repite si
  // la persona recarga, cierra la pestaña o se va a otra página sin saltarlo.
  useEffect(() => {
    if (!arrancaSolo) return;
    marcarRecorridoVisto(nombre);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEstado("abierto");
  }, [arrancaSolo, nombre]);

  return {
    abierto: estado === "abierto" || arrancaSolo,
    iniciar: () => setEstado("abierto"),
    cerrar: () => {
      marcarRecorridoVisto(nombre);
      setEstado("cerrado");
    },
  };
}
