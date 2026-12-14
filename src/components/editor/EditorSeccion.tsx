"use client";

import { Button } from "@/components/ui";
import { origenesPosibles, preguntasEnOrden } from "@/lib/template/condiciones";
import type { Direccion } from "@/lib/template/operaciones";
import type { Formulario, Pregunta, Seccion } from "@/lib/template/schema";
import { CampoNombre } from "./CampoNombre";
import { FormularioPregunta } from "./FormularioPregunta";
import { idBoton, TarjetaPregunta } from "./TarjetaPregunta";

export type Edicion = { tipo: "nueva"; seccionId: string } | { tipo: "editar"; preguntaId: string };

export interface AccionesSeccion {
  empezarRenombrar: (seccionId: string) => void;
  terminarRenombrar: (seccionId: string, nombre?: string) => void;
  moverSeccion: (seccionId: string, direccion: Direccion) => void;
  eliminarSeccion: (seccion: Seccion) => void;
  abrirNueva: (seccionId: string) => void;
  abrirEdicion: (preguntaId: string) => void;
  cerrarEdicion: (focoEn: string) => void;
  guardarPregunta: (seccionId: string, pregunta: Pregunta, esNueva: boolean) => void;
  moverPregunta: (pregunta: Pregunta, direccion: Direccion) => void;
  eliminarPregunta: (pregunta: Pregunta) => void;
}

export interface EditorSeccionProps {
  formulario: Formulario;
  seccion: Seccion;
  indice: number;
  edicion: Edicion | null;
  renombrando: boolean;
  acciones: AccionesSeccion;
}

export function EditorSeccion({
  formulario,
  seccion,
  indice,
  edicion,
  renombrando,
  acciones,
}: EditorSeccionProps) {
  const total = formulario.secciones.length;
  const nombre = `«${seccion.titulo}»`;
  const idTitulo = `titulo-seccion-${seccion.id}`;
  const textos = new Map(preguntasEnOrden(formulario).map((p) => [p.id, p.texto]));
  const agregando = edicion?.tipo === "nueva" && edicion.seccionId === seccion.id;

  return (
    <section
      aria-labelledby={idTitulo}
      className="flex flex-col gap-4 rounded-xl border border-borde-suave bg-background p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={idTitulo} className="text-xl font-bold text-texto">
          {`${indice + 1}. ${seccion.titulo}`}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button
            id={idBoton("nombre", seccion.id)}
            variante="secundario"
            className="px-3"
            aria-label={`Cambiar nombre de la sección ${nombre}`}
            onClick={() => acciones.empezarRenombrar(seccion.id)}
          >
            Cambiar nombre
          </Button>
          <Button
            id={idBoton("subir", seccion.id)}
            variante="secundario"
            className="px-3"
            aria-label={`Subir la sección ${nombre}`}
            disabled={indice === 0}
            onClick={() => acciones.moverSeccion(seccion.id, "arriba")}
          >
            Subir
          </Button>
          <Button
            id={idBoton("bajar", seccion.id)}
            variante="secundario"
            className="px-3"
            aria-label={`Bajar la sección ${nombre}`}
            disabled={indice === total - 1}
            onClick={() => acciones.moverSeccion(seccion.id, "abajo")}
          >
            Bajar
          </Button>
          <Button
            variante="peligro-secundario"
            className="px-3"
            aria-label={`Eliminar la sección ${nombre}`}
            onClick={() => acciones.eliminarSeccion(seccion)}
          >
            Eliminar sección
          </Button>
        </div>
      </div>

      {renombrando && (
        <CampoNombre
          label="Nombre de la sección"
          inicial={seccion.titulo}
          mensajeVacio="Escribe el título de la sección."
          alGuardar={(n) => acciones.terminarRenombrar(seccion.id, n)}
          alCancelar={() => acciones.terminarRenombrar(seccion.id)}
        />
      )}

      {seccion.preguntas.length === 0 && !agregando && (
        <p className="text-base text-texto-suave">Esta sección todavía no tiene preguntas.</p>
      )}

      {seccion.preguntas.length > 0 && (
        <ol className="flex flex-col gap-3">
          {seccion.preguntas.map((p, j) => {
            const editando = edicion?.tipo === "editar" && edicion.preguntaId === p.id;
            return (
              <TarjetaPregunta
                key={p.id}
                pregunta={p}
                textoOrigen={p.condicion && textos.get(p.condicion.preguntaId)}
                esPrimera={j === 0}
                esUltima={j === seccion.preguntas.length - 1}
                alEditar={() => acciones.abrirEdicion(p.id)}
                alMover={(d) => acciones.moverPregunta(p, d)}
                alEliminar={() => acciones.eliminarPregunta(p)}
              >
                {editando && (
                  <FormularioPregunta
                    inicial={p}
                    origenes={origenesPosibles(formulario, { preguntaId: p.id })}
                    alGuardar={(nueva) => acciones.guardarPregunta(seccion.id, nueva, false)}
                    alCancelar={() => acciones.cerrarEdicion(idBoton("editar", p.id))}
                  />
                )}
              </TarjetaPregunta>
            );
          })}
        </ol>
      )}

      {agregando ? (
        <FormularioPregunta
          origenes={origenesPosibles(formulario, { seccionId: seccion.id })}
          alGuardar={(nueva) => acciones.guardarPregunta(seccion.id, nueva, true)}
          alCancelar={() => acciones.cerrarEdicion(idBoton("agregar", seccion.id))}
        />
      ) : (
        <div>
          <Button
            id={idBoton("agregar", seccion.id)}
            variante="secundario"
            aria-label={`Agregar pregunta a ${nombre}`}
            onClick={() => acciones.abrirNueva(seccion.id)}
          >
            <span aria-hidden="true">+</span> Agregar pregunta
          </Button>
        </div>
      )}
    </section>
  );
}
