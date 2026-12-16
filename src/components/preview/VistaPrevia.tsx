"use client";

import { useState } from "react";
import { ajustarAlto } from "@/lib/ajustar-alto";
import { OPCION_OTRA, opcionesDePregunta } from "@/lib/listas-precargadas";
import {
  formularioParaEntregar,
  preguntasEnOrden,
  preguntasVisibles,
} from "@/lib/template/condiciones";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, Pregunta } from "@/lib/template/schema";

type Respuestas = Record<string, string>;

const claseCampo =
  "min-h-11 w-full rounded-lg border border-borde bg-superficie px-3.5 py-2 text-base text-texto " +
  "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-foco";

/**
 * Vista previa del formulario tal como se entregará. Es interactiva solo
 * para probar las preguntas condicionales: las respuestas no se guardan.
 */
export function VistaPrevia({ formulario: completo }: { formulario: Formulario }) {
  // Las secciones ocultas no se entregan: tampoco salen en la vista previa.
  const formulario = formularioParaEntregar(completo);
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const visibles = preguntasVisibles(formulario, respuestas);
  const textos = new Map(preguntasEnOrden(formulario).map((p) => [p.id, p.texto]));
  const nota = (p: Pregunta) =>
    p.condicion &&
    `Este campo aparece solo porque la respuesta a «${textos.get(p.condicion.preguntaId)}» es «${p.condicion.valorEsperado}».`;
  const responder = (id: string, valor: string) =>
    setRespuestas((r) => ({ ...r, [id]: valor }));

  return (
    <article className="flex flex-col gap-10 rounded-xl border border-borde-medio bg-superficie p-6 shadow-sm sm:p-12">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight text-texto">{formulario.titulo}</h2>
        <p className="text-base text-texto-suave">
          {ETIQUETAS_PERSONA[formulario.tipoPersona]} · Formulario de debida diligencia
        </p>
        <p className="text-sm text-texto-suave">
          Vista previa en vivo: puedes probar las respuestas; no se guardan.
        </p>
        <p className="text-sm text-texto-suave">
          Los campos marcados con <span aria-hidden="true">*</span>
          <span className="sr-only">asterisco</span> son obligatorios.
        </p>
      </header>

      {formulario.secciones.map((seccion, i) => (
        <section key={seccion.id} className="flex flex-col gap-5">
          <h3 className="border-b border-borde-suave pb-3 text-lg font-semibold text-texto">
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
                nota={nota(p)}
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
  nota,
  alResponder,
}: {
  pregunta: Pregunta;
  valor: string;
  nota?: string;
  alResponder: (valor: string) => void;
}) {
  const id = `vista-${p.id}`;
  const campo = <Control pregunta={p} id={id} valor={valor} alResponder={alResponder} nota={nota} />;
  if (!nota) return campo;
  // Pregunta condicional: recuadro gris con la explicación de por qué aparece.
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-borde-suave bg-fondo-vista p-5">
      {campo}
      <p id={`${id}-nota`} className="text-sm text-texto-suave">
        {nota}
      </p>
    </div>
  );
}

function Control({
  pregunta: p,
  id,
  valor,
  nota,
  alResponder,
}: {
  pregunta: Pregunta;
  id: string;
  valor: string;
  nota?: string;
  alResponder: (valor: string) => void;
}) {
  const requerido = p.obligatoria || undefined;
  const descrito = nota ? `${id}-nota` : undefined;

  if (p.tipo === "si_no") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} id={`${id}-etiqueta`} />
        <div
          role="radiogroup"
          aria-labelledby={`${id}-etiqueta`}
          aria-required={requerido}
          aria-describedby={descrito}
          className="inline-flex self-start overflow-hidden rounded-lg border border-borde"
        >
          {opcionesDePregunta(p).map((opcion) => (
            <label
              key={opcion}
              className={
                "flex min-h-11 min-w-20 cursor-pointer items-center justify-center px-5 text-base " +
                "font-medium text-texto not-last:border-r not-last:border-borde " +
                "has-checked:bg-primario has-checked:text-white " +
                "has-focus-visible:outline-3 has-focus-visible:-outline-offset-4 has-focus-visible:outline-foco"
              }
            >
              <input
                type="radio"
                name={id}
                value={opcion}
                checked={valor === opcion}
                onChange={() => alResponder(opcion)}
                className="sr-only"
              />
              {opcion}
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (p.tipo === "lista_opciones" && p.seleccionMultiple) {
    return <ListaMultiple pregunta={p} id={id} descrito={descrito} />;
  }

  if (p.tipo === "lista_opciones") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} htmlFor={id} />
        <select
          id={id}
          value={valor}
          aria-required={requerido}
          aria-describedby={descrito}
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
        {/* Se queda al ancho de su tarjeta y crece en alto con el texto. */}
        <textarea
          id={id}
          rows={3}
          aria-required={requerido}
          aria-describedby={descrito}
          onInput={(e) => ajustarAlto(e.currentTarget)}
          className={`${claseCampo} min-h-24 resize-none overflow-hidden [field-sizing:content]`}
        />
      </div>
    );
  }

  if (p.tipo === "fecha") {
    return (
      <div className="flex flex-col gap-2">
        <Etiqueta pregunta={p} htmlFor={id} />
        <input id={id} type="date" aria-required={requerido} aria-describedby={descrito} className={`${claseCampo} sm:w-56`} />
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
          aria-describedby={descrito}
          className={`${claseCampo} ${numerico ? "sm:w-56" : ""}`.trim()}
        />
        {p.formato === "porcentaje" && (
          <span className="text-base font-semibold text-texto-suave">%</span>
        )}
      </div>
    </div>
  );
}

/** Lista de varias respuestas: casillas cuadradas que se marcan a la vez. */
function ListaMultiple({
  pregunta: p,
  id,
  descrito,
}: {
  pregunta: Pregunta;
  id: string;
  descrito?: string;
}) {
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const todas = [
    ...opcionesDePregunta(p),
    ...(p.permiteOtra ? [OPCION_OTRA] : []),
  ];

  function alternar(opcion: string, marcada: boolean) {
    setMarcadas((actuales) =>
      marcada ? [...actuales, opcion] : actuales.filter((o) => o !== opcion),
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <fieldset aria-describedby={descrito} className="flex flex-col gap-2">
        <legend className="mb-2 text-base font-semibold text-texto">
          {p.texto}
          {p.obligatoria && (
            <span className="text-peligro" aria-hidden="true">
              {" "}
              *
            </span>
          )}{" "}
          <span className="font-normal text-texto-suave">
            (puede marcar varias)
          </span>
        </legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {todas.map((opcion) => (
            <label
              key={opcion}
              className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-texto"
            >
              <input
                type="checkbox"
                value={opcion}
                checked={marcadas.includes(opcion)}
                onChange={(e) => alternar(opcion, e.target.checked)}
                className="size-5 shrink-0 rounded accent-primario"
              />
              {opcion}
            </label>
          ))}
        </div>
      </fieldset>
      {p.permiteOtra && marcadas.includes(OPCION_OTRA) && (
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
