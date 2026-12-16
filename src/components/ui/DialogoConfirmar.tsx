"use client";

import { useId, type ReactNode } from "react";
import { Button } from "./Button";
import { Dialogo } from "./Dialogo";

export interface DialogoConfirmarProps {
  abierto: boolean;
  /** La pregunta, por ejemplo «¿Eliminar la sección «Datos»?». */
  titulo: string;
  /** Qué pasará si se confirma, en frases cortas. */
  children: ReactNode;
  /** Texto del botón que hace la acción, por ejemplo «Eliminar sección». */
  textoConfirmar: string;
  textoCancelar?: string;
  /** Mientras se hace la acción: botones desactivados y texto de espera. */
  ocupado?: boolean;
  textoOcupado?: string;
  alConfirmar: () => void;
  alCancelar: () => void;
}

/**
 * Ventana de advertencia antes de una acción que borra algo. El foco empieza
 * en «Cancelar», la opción segura; Escape y la X también cancelan.
 */
export function DialogoConfirmar({
  abierto,
  titulo,
  children,
  textoConfirmar,
  textoCancelar = "Cancelar",
  ocupado = false,
  textoOcupado,
  alConfirmar,
  alCancelar,
}: DialogoConfirmarProps) {
  const id = useId();
  const cancelar = () => {
    if (!ocupado) alCancelar();
  };
  return (
    <Dialogo
      abierto={abierto}
      titulo={titulo}
      alCerrar={cancelar}
      rol="alertdialog"
      idDescripcion={`${id}-descripcion`}
      ancho="max-w-lg"
    >
      <div id={`${id}-descripcion`} className="flex flex-col gap-3 text-base text-texto">
        {children}
      </div>
      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <Button variante="secundario" onClick={cancelar} disabled={ocupado}>
          {textoCancelar}
        </Button>
        <Button variante="peligro" onClick={alConfirmar} disabled={ocupado}>
          {ocupado && textoOcupado ? textoOcupado : textoConfirmar}
        </Button>
      </div>
    </Dialogo>
  );
}
