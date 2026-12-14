import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { describirPregunta } from "@/lib/template/etiquetas";
import type { Direccion } from "@/lib/template/operaciones";
import type { Pregunta } from "@/lib/template/schema";

export interface TarjetaPreguntaProps {
  pregunta: Pregunta;
  /** Texto de la pregunta de la que depende, si tiene condición. */
  textoOrigen?: string;
  esPrimera: boolean;
  esUltima: boolean;
  alEditar: () => void;
  alMover: (direccion: Direccion) => void;
  alEliminar: () => void;
  /** Formulario de edición abierto justo debajo de la pregunta. */
  children?: ReactNode;
}

export const idBoton = (accion: string, id: string) => `btn-${accion}-${id}`;

const botonCompacto = "px-3";

export function TarjetaPregunta({
  pregunta: p,
  textoOrigen,
  esPrimera,
  esUltima,
  alEditar,
  alMover,
  alEliminar,
  children,
}: TarjetaPreguntaProps) {
  const nombre = `«${p.texto}»`;

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-borde-suave bg-superficie p-4">
      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-base font-semibold text-texto">{p.texto}</p>
          <p className="text-sm text-texto-suave">
            {`${describirPregunta(p)} · ${p.obligatoria ? "Obligatoria" : "Opcional"}`}
          </p>
          {p.condicion && (
            <p className="text-sm font-medium text-primario">
              {`Se muestra si «${textoOrigen ?? "otra pregunta"}» es «${p.condicion.valorEsperado}»`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            id={idBoton("editar", p.id)}
            variante="secundario"
            className={botonCompacto}
            aria-label={`Editar ${nombre}`}
            onClick={alEditar}
          >
            Editar
          </Button>
          <Button
            id={idBoton("subir", p.id)}
            variante="secundario"
            className={botonCompacto}
            aria-label={`Subir ${nombre}`}
            disabled={esPrimera}
            onClick={() => alMover("arriba")}
          >
            Subir
          </Button>
          <Button
            id={idBoton("bajar", p.id)}
            variante="secundario"
            className={botonCompacto}
            aria-label={`Bajar ${nombre}`}
            disabled={esUltima}
            onClick={() => alMover("abajo")}
          >
            Bajar
          </Button>
          <Button
            variante="peligro-secundario"
            className={botonCompacto}
            aria-label={`Eliminar ${nombre}`}
            onClick={alEliminar}
          >
            Eliminar
          </Button>
        </div>
      </div>
      {children}
    </li>
  );
}
