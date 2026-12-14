"use client";

import { useId, type ReactNode } from "react";
import {
  Button,
  Dialogo,
  IconoArchivo,
  IconoArchivoMarcado,
} from "@/components/ui";
import { descargarArchivo } from "@/lib/export/descarga";
import { generarHtml, nombreArchivo } from "@/lib/export/html";
import type { Formulario } from "@/lib/template/schema";

/** Ventana "Descargar formulario" (ver docs/design-reference/5-exportacion.png). */
export function DialogoDescarga({
  abierto,
  formulario,
  alCerrar,
}: {
  abierto: boolean;
  formulario: Formulario;
  alCerrar: () => void;
}) {
  return (
    <Dialogo
      abierto={abierto}
      titulo="Descargar formulario"
      subtitulo={`Plantilla: ${formulario.titulo}`}
      alCerrar={alCerrar}
    >
      <ul className="flex flex-col gap-4">
        <OpcionDescarga
          icono={<IconoArchivo className="size-6" />}
          titulo="Archivo HTML"
          descripcion="Se abre en cualquier navegador. Permite llenar los campos en pantalla y luego imprimirlo o guardarlo."
          boton={
            <Button
              variante="secundario"
              aria-label="Descargar archivo HTML"
              onClick={() =>
                descargarArchivo(
                  nombreArchivo(formulario.titulo, "html"),
                  generarHtml(formulario),
                  "text/html;charset=utf-8",
                )
              }
            >
              Descargar
            </Button>
          }
        />
        <OpcionDescarga
          icono={<IconoArchivoMarcado className="size-6" />}
          titulo="PDF rellenable"
          descripcion="Se completa directamente en cualquier lector de PDF, sin necesidad de imprimirlo. Recomendado para enviar al cliente."
          resaltada
          boton={
            // Llega con la rama de exportación PDF.
            <Button disabled aria-label="PDF rellenable: próximamente">
              Próximamente
            </Button>
          }
        />
      </ul>
    </Dialogo>
  );
}

function OpcionDescarga({
  icono,
  titulo,
  descripcion,
  boton,
  resaltada = false,
}: {
  icono: ReactNode;
  titulo: string;
  descripcion: string;
  boton: ReactNode;
  resaltada?: boolean;
}) {
  const id = useId();
  return (
    <li
      aria-labelledby={id}
      className={
        "flex flex-col gap-4 rounded-[10px] border border-borde-medio p-5 sm:flex-row sm:items-center " +
        (resaltada ? "bg-fondo-vista" : "bg-superficie")
      }
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-gris-claro text-texto"
      >
        {icono}
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <h3 id={id} className="text-lg font-semibold text-texto">
          {titulo}
        </h3>
        <p className="text-base text-texto-suave">{descripcion}</p>
      </div>
      <div className="shrink-0">{boton}</div>
    </li>
  );
}
