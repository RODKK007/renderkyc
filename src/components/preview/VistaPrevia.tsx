"use client";

import { useState } from "react";
import { OPCION_OTRA, opcionesDePregunta } from "@/lib/listas-precargadas";
import { preguntasVisibles } from "@/lib/template/condiciones";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, Pregunta } from "@/lib/template/schema";

type Respuestas = Record<string, string>;

const claseCampo =
  "min-h-11 w-full rounded-md border-2 border-borde bg-superficie px-3 py-2 text-base text-texto " +
  "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-foco";

/**
 * Vista previa del formulario tal como se entregará. Es interactiva solo
 * para probar las preguntas condicionales: las respuestas no se guardan.
 */
export function VistaPrevia({ formulario }: { formulario: Formulario }) {
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const visibles = preguntasVisibles(formulario, respuestas);
  const responder = (id: string, valor: string) =>
    setRespuestas((r) => ({ ...r, [id]: valor }));

  return (
    <article className="flex flex-col gap-8 rounded-xl border border-borde-suave bg-superficie p-6 shadow-sm sm:p-8">
      <header className="flex flex-col gap-1 border-b-2 border-primario pb-4 text-center">
        <h2 className="text-2xl font-bold text-texto">{formulario.titulo}</h2>
        <p className="text-base text-texto-suave">
          {ETIQUETAS_PERSONA[formulario.tipoPersona]} · Formulario de debida diligencia
        </p>
        <p className="text-sm text-texto-suave">
          Los campos marcados con <span aria-hidden="true">*</span>
          <span className="sr-only">asterisco</span> son obligatorios.
        </p>
      </header>

      {formulario.secciones.map((seccion, i) => (
        <section key={seccion.id} className="flex flex-col gap-5">
          <h3 className="border-b border-borde-suave pb-2 text-lg font-bold text-primario">
            {`${i + 1}. ${seccion.titulo}`}
          </h3>
          {seccion.preguntas.length === 0 && (
            <p className="text-base text-texto-suave">Esta sección no tiene preguntas.</p>
          )}
          {seccion.preguntas
            .filter((p) => visibles.has(p.id))
            .map((p) => (
              <CampoVistaPrevia
                key={p.id}
                pregunta={p}
                valor={respuestas[p.id] ?? ""}
                alResponder={(v) => responder(p.id, v)}
              />
            ))}
        </section>
      ))}
    </article>
  );
}

function Etiqueta({ pregunta, htmlFor, id }: { pregunta: Pregunta; htmlFor?: string; id?: string }) {
  const contenido = (
    <>
      <span>{pregunta.texto}</span>
      {pregunta.obligatoria && (
        <span aria-hidden="true" className="ml-1 text-peligro">
          *
        </span>
      )}
    </>
  );
  const clase = "text-base font-semibold text-texto";
  return htmlFor ? (
    <label htmlFor={htmlFor} className={clase}>
      {contenido}
    </label>
  ) : (
    <p id={id} className={clase}>
      {contenido}
    </p>
  );
}

function CampoVistaPrevia({
  pregunta: p,
  valor,
  alResponder,
}: {
  pregunta: Pregunta;
  valor: string;
  alResponder: (valor: string) => void;
}) {
  const id = `vista-${p.id}`;
  const requerido = p.obligatoria || undefined;

  if (p.tipo === "si_no") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} id={`${id}-etiqueta`} />
        <div
          role="radiogroup"
          aria-labelledby={`${id}-etiqueta`}
          aria-required={requerido}
          className="flex gap-6"
        >
          {opcionesDePregunta(p).map((opcion) => (
            <label key={opcion} className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
              <input
                type="radio"
                name={id}
                value={opcion}
                checked={valor === opcion}
                onChange={() => alResponder(opcion)}
                className="size-5 accent-primario focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
              />
              {opcion}
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (p.tipo === "lista_opciones") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} htmlFor={id} />
        <select
          id={id}
          value={valor}
          aria-required={requerido}
          onChange={(e) => alResponder(e.target.value)}
          className={claseCampo}
        >
          <option value="">Elige una opción</option>
          {opcionesDePregunta(p).map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
          {p.permiteOtra && <option value={OPCION_OTRA}>{OPCION_OTRA}</option>}
        </select>
        {p.permiteOtra && valor === OPCION_OTRA && (
          <div className="flex flex-col gap-2 pl-4">
            <label htmlFor={`${id}-otra`} className="text-base text-texto">
              Especifique: {p.texto}
            </label>
            <input id={`${id}-otra`} type="text" className={claseCampo} />
          </div>
        )}
      </div>
    );
  }

  if (p.tipo === "parrafo") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} htmlFor={id} />
        <textarea id={id} rows={3} aria-required={requerido} className={claseCampo} />
      </div>
    );
  }

  if (p.tipo === "fecha") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} htmlFor={id} />
        <input id={id} type="date" aria-required={requerido} className={`${claseCampo} sm:w-56`} />
      </div>
    );
  }

  // Texto corto, con su formato.
  const numerico = p.formato !== undefined;
  return (
    <div className="flex flex-col gap-2">
      <Etiqueta pregunta={p} htmlFor={id} />
      <div className="flex items-center gap-2">
        {p.formato === "moneda" && (
          <span className="text-base font-semibold text-texto-suave">B/.</span>
        )}
        <input
          id={id}
          type="text"
          inputMode={numerico ? "decimal" : undefined}
          aria-required={requerido}
          className={`${claseCampo} ${numerico ? "sm:w-56" : ""}`.trim()}
        />
        {p.formato === "porcentaje" && (
          <span className="text-base font-semibold text-texto-suave">%</span>
        )}
      </div>
    </div>
  );
}
