"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AreaTexto, Button, Casilla, Input, Select } from "@/components/ui";
import { erroresPorCampo } from "@/lib/auth/validacion";
import { generarId as idNuevo } from "@/lib/id";
import { NOMBRES_LISTAS, OPCION_OTRA } from "@/lib/listas-precargadas";
import { valoresPosibles } from "@/lib/template/condiciones";
import { ETIQUETAS_FORMATO, ETIQUETAS_TIPO } from "@/lib/template/etiquetas";
import {
  esquemaPregunta,
  FORMATOS_TEXTO,
  LISTAS_PREDEFINIDAS,
  TIPOS_PREGUNTA,
  type FormatoTexto,
  type ListaPredefinida,
  type Pregunta,
  type TipoPregunta,
} from "@/lib/template/schema";

export interface FormularioPreguntaProps {
  /** Pregunta a editar; sin ella se crea una nueva. */
  inicial?: Pregunta;
  /** Preguntas anteriores de las que esta puede depender. */
  origenes: Pregunta[];
  alGuardar: (pregunta: Pregunta) => void;
  alCancelar: () => void;
  generarId?: () => string;
}

type FuenteLista = "preparada" | "propia";

/**
 * Formulario de una pregunta. Se abre en línea dentro del editor (debajo de
 * la pregunta que se edita, o al final de la sección si es nueva).
 */
export function FormularioPregunta({
  inicial,
  origenes,
  alGuardar,
  alCancelar,
  generarId = idNuevo,
}: FormularioPreguntaProps) {
  const idBase = useId();
  const refTexto = useRef<HTMLInputElement>(null);

  const [texto, setTexto] = useState(inicial?.texto ?? "");
  const [tipo, setTipo] = useState<TipoPregunta>(inicial?.tipo ?? "texto_corto");
  const [formato, setFormato] = useState<FormatoTexto | "">(inicial?.formato ?? "");
  const [fuente, setFuente] = useState<FuenteLista>(
    inicial?.listaPredefinida ? "preparada" : "propia",
  );
  const [lista, setLista] = useState<ListaPredefinida>(inicial?.listaPredefinida ?? "pais");
  const [opcionesTexto, setOpcionesTexto] = useState((inicial?.opciones ?? []).join("\n"));
  const [permiteOtra, setPermiteOtra] = useState(inicial?.permiteOtra ?? false);
  const [obligatoria, setObligatoria] = useState(inicial?.obligatoria ?? true);
  const [usaCondicion, setUsaCondicion] = useState(Boolean(inicial?.condicion));
  const [origenId, setOrigenId] = useState(
    inicial?.condicion?.preguntaId ?? origenes[0]?.id ?? "",
  );
  const [valor, setValor] = useState(inicial?.condicion?.valorEsperado ?? "");
  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    refTexto.current?.focus();
  }, []);

  const origen = origenes.find((p) => p.id === origenId);
  const valores = origen ? valoresPosibles(origen) : [];

  function elegirOrigen(id: string) {
    setOrigenId(id);
    const nuevo = origenes.find((p) => p.id === id);
    setValor(nuevo ? (valoresPosibles(nuevo)[0] ?? "") : "");
  }

  function activarCondicion(activa: boolean) {
    setUsaCondicion(activa);
    if (activa && !valores.includes(valor)) setValor(valores[0] ?? "");
  }

  function armarPregunta(): Pregunta {
    const p: Pregunta = { id: inicial?.id ?? generarId(), texto, tipo, obligatoria };
    if (tipo === "texto_corto" && formato) p.formato = formato;
    if (tipo === "lista_opciones") {
      if (fuente === "preparada") p.listaPredefinida = lista;
      else
        p.opciones = opcionesTexto
          .split("\n")
          .map((o) => o.trim())
          .filter(Boolean);
      if (permiteOtra) p.permiteOtra = true;
    }
    if (usaCondicion) p.condicion = { preguntaId: origenId, valorEsperado: valor };
    return p;
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    // La pregunta elegida pudo eliminarse o moverse mientras este formulario
    // estaba abierto: se pide elegir otra en vez de guardar una condición rota.
    if (usaCondicion && !origen) {
      setErrores({ condicion: "La pregunta elegida ya no existe. Elige otra." });
      if (origenes.length > 0) elegirOrigen(origenes[0].id);
      else setUsaCondicion(false);
      return;
    }
    const resultado = esquemaPregunta.safeParse(armarPregunta());
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      return;
    }
    setErrores({});
    alGuardar(resultado.data);
  }

  return (
    <form
      aria-label={inicial ? "Editar pregunta" : "Nueva pregunta"}
      noValidate
      onSubmit={enviar}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          alCancelar();
        }
      }}
      className="flex flex-col gap-4 rounded-xl border-2 border-primario bg-primario-claro p-5"
    >
      <Input
        ref={refTexto}
        label="Texto de la pregunta"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        error={errores.texto}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo de respuesta"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoPregunta)}
        >
          {TIPOS_PREGUNTA.map((t) => (
            <option key={t} value={t}>
              {ETIQUETAS_TIPO[t]}
            </option>
          ))}
        </Select>

        {tipo === "texto_corto" && (
          <Select
            label="Formato"
            value={formato}
            onChange={(e) => setFormato(e.target.value as FormatoTexto | "")}
            error={errores.formato}
          >
            <option value="">Texto libre</option>
            {FORMATOS_TEXTO.map((f) => (
              <option key={f} value={f}>
                {ETIQUETAS_FORMATO[f]}
              </option>
            ))}
          </Select>
        )}
      </div>

      {tipo === "lista_opciones" && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-base font-semibold text-texto">Opciones de la lista</legend>
          <div className="flex flex-wrap gap-x-6">
            {(
              [
                ["propia", "Escribir mis propias opciones"],
                ["preparada", "Usar una lista ya preparada"],
              ] as const
            ).map(([valorFuente, etiqueta]) => (
              <label
                key={valorFuente}
                className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-texto"
              >
                <input
                  type="radio"
                  name={`${idBase}-fuente`}
                  value={valorFuente}
                  checked={fuente === valorFuente}
                  onChange={() => setFuente(valorFuente)}
                  className="size-6 accent-primario focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
                />
                {etiqueta}
              </label>
            ))}
          </div>

          {fuente === "preparada" ? (
            <Select
              label="Lista"
              value={lista}
              onChange={(e) => setLista(e.target.value as ListaPredefinida)}
              ayuda="La lista se mantiene actualizada en un solo lugar para todos los formularios."
            >
              {LISTAS_PREDEFINIDAS.map((l) => (
                <option key={l} value={l}>
                  {NOMBRES_LISTAS[l]}
                </option>
              ))}
            </Select>
          ) : (
            <AreaTexto
              label="Opciones"
              ayuda="Escribe una opción por línea."
              value={opcionesTexto}
              onChange={(e) => setOpcionesTexto(e.target.value)}
              error={errores.opciones}
            />
          )}

          <Casilla
            label={`Agregar la opción «${OPCION_OTRA}»`}
            checked={permiteOtra}
            onChange={(e) => setPermiteOtra(e.target.checked)}
          />
        </fieldset>
      )}

      <Casilla
        label="Respuesta obligatoria"
        checked={obligatoria}
        onChange={(e) => setObligatoria(e.target.checked)}
      />

      <div className="flex flex-col gap-3">
        <Casilla
          label="Mostrar esta pregunta solo si se responde otra de cierta forma"
          checked={usaCondicion}
          disabled={origenes.length === 0}
          onChange={(e) => activarCondicion(e.target.checked)}
          ayuda={
            origenes.length === 0
              ? "Para usarlo, agrega antes una pregunta de Sí o No o de lista."
              : undefined
          }
        />
        {usaCondicion && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Depende de la pregunta"
              value={origenId}
              onChange={(e) => elegirOrigen(e.target.value)}
              error={errores.condicion}
            >
              {origenes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.texto}
                </option>
              ))}
            </Select>
            <Select
              label="Cuando la respuesta sea"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            >
              {valores.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit">Guardar pregunta</Button>
        <Button variante="secundario" onClick={alCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
