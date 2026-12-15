"use client";

import { useId, useState, type ReactNode } from "react";
import {
  Button,
  Dialogo,
  IconoArchivo,
  IconoArchivoMarcado,
  IconoDescarga,
} from "@/components/ui";
import { descargarArchivo } from "@/lib/export/descarga";
import { generarHtml, nombreArchivo } from "@/lib/export/html";
import { exportarPlantilla } from "@/lib/export/json";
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
  const [preparandoPdf, setPreparandoPdf] = useState(false);
  const [errorPdf, setErrorPdf] = useState(false);

  async function descargarPdf() {
    setPreparandoPdf(true);
    setErrorPdf(false);
    try {
      // pdf-lib se carga solo al pedir el PDF, para no pesar en el editor.
      const { generarPdf } = await import("@/lib/export/pdf");
      descargarArchivo(
        nombreArchivo(formulario.titulo, "pdf"),
        await generarPdf(formulario),
        "application/pdf",
      );
    } catch (error) {
      // Para soporte: el error técnico, sin datos del formulario.
      console.error("No se pudo generar el PDF", error);
      setErrorPdf(true);
    } finally {
      setPreparandoPdf(false);
    }
  }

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
            <Button
              aria-label="Descargar PDF rellenable"
              aria-busy={preparandoPdf || undefined}
              disabled={preparandoPdf}
              onClick={descargarPdf}
            >
              {preparandoPdf ? "Preparando…" : "Descargar"}
            </Button>
          }
        />
        <OpcionDescarga
          icono={<IconoDescarga className="size-6" />}
          titulo="Copia de la plantilla"
          descripcion="Para compartirla con un compañero o guardar esta versión. Se vuelve a abrir desde «Mis formularios» con «Cargar plantilla»."
          boton={
            <Button
              variante="secundario"
              aria-label="Descargar copia de la plantilla"
              onClick={() =>
                descargarArchivo(
                  nombreArchivo(formulario.titulo, "plantilla.json"),
                  exportarPlantilla(formulario),
                  "application/json",
                )
              }
            >
              Descargar
            </Button>
          }
        />
      </ul>
      {errorPdf && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-peligro bg-peligro-claro px-4 py-3 text-base text-peligro"
        >
          No se pudo preparar el PDF. Inténtalo de nuevo; si sigue fallando,
          descarga el archivo HTML.
        </p>
      )}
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
