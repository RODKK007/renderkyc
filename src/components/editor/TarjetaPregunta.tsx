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

const recortar = (t: string, max = 28) => (t.length > max ? `${t.slice(0, max - 1)}…` : t);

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
  const condicion =
    p.condicion && `Se muestra si «${textoOrigen ?? "otra pregunta"}» es «${p.condicion.valorEsperado}»`;

  return (
    <li className="flex gap-2 rounded-lg py-2 pr-1 pl-2 hover:bg-fondo-vista">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1.5">
        <p className="text-base text-texto">{p.texto}</p>
        <div className="flex flex-wrap gap-1.5">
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
      </div>
      <div className="flex shrink-0 flex-wrap items-start justify-end">
        <BotonIcono id={idBoton("editar", p.id)} aria-label={`Editar ${nombre}`} onClick={alEditar}>
          <IconoLapiz />
        </BotonIcono>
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
        <BotonIcono peligro aria-label={`Eliminar ${nombre}`} onClick={alEliminar}>
          <IconoCerrar />
        </BotonIcono>
      </div>
    </li>
  );
}
