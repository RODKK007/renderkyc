"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VistaPrevia } from "@/components/preview/VistaPrevia";
import { IconoLapiz, clasesBoton } from "@/components/ui";
import { almacenApp } from "@/lib/almacen/app";
import type { AlmacenFormularios } from "@/lib/almacen/formularios";
import type { Formulario } from "@/lib/template/schema";

const enlaceVolver =
  "inline-flex min-h-11 items-center text-base font-semibold text-texto underline " +
  "underline-offset-4 hover:text-primario-hover " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco";

/** Vista previa de un formulario guardado, sin el editor. */
export function VistaPreviaFormulario({
  id,
  almacen = almacenApp(),
}: {
  id: string;
  almacen?: AlmacenFormularios;
}) {
  // undefined: cargando; null: no existe.
  const [formulario, setFormulario] = useState<Formulario | null>();

  useEffect(() => {
    let vigente = true;
    almacen.obtener(id).then(
      (f) => vigente && setFormulario(f),
      () => vigente && setFormulario(null),
    );
    return () => {
      vigente = false;
    };
  }, [almacen, id]);

  const volver = (
    <Link href="/formularios" className={enlaceVolver}>
      <span aria-hidden="true">←&nbsp;</span>Volver a mis formularios
    </Link>
  );

  if (formulario === undefined) {
    return <p className="text-base text-texto-suave">Cargando formulario…</p>;
  }
  if (formulario === null) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-3xl font-bold text-texto">No encontramos este formulario</h1>
        <p className="text-base text-texto-suave">
          Puede que se haya eliminado o que se haya creado en otro navegador.
        </p>
        {volver}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {volver}
        <Link href={`/formularios/${formulario.id}`} className={clasesBoton("secundario")}>
          <IconoLapiz />
          Editar
        </Link>
      </div>
      <VistaPrevia formulario={formulario} />
    </div>
  );
}
