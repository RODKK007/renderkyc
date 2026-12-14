"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  AreaTexto,
  Button,
  Casilla,
  Input,
  Interruptor,
  OpcionTarjeta,
  Select,
} from "@/components/ui";
import { erroresPorCampo } from "@/lib/auth/validacion";
import { generarId as idNuevo } from "@/lib/id";
import { NOMBRES_LISTAS, OPCION_OTRA } from "@/lib/listas-precargadas";
import { valoresPosibles } from "@/lib/template/condiciones";
import { OPCIONES_TIPO, opcionDePregunta } from "@/lib/template/etiquetas";
import {
  esquemaPregunta,
  LISTAS_PREDEFINIDAS,
  type ListaPredefinida,
  type Pregunta,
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
 * Formulario de una pregunta. El editor lo muestra dentro de una ventana
 * emergente (Dialogo).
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
  const [clave, setClave] = useState(
    opcionDePregunta(inicial?.tipo ?? "texto_corto", inicial?.formato).clave,
  );
  const opcionTipo = OPCIONES_TIPO.find((o) => o.clave === clave) ?? OPCIONES_TIPO[0];
  const { tipo, formato } = opcionTipo;
  const [fuente, setFuente] = useState<FuenteLista>(
    inicial?.listaPredefinida ? "preparada" : "propia",
  );
  const [lista, setLista] = useState<ListaPredefinida>(inicial?.listaPredefinida ?? "pais");
  const [opcionesTexto, setOpcionesTexto] = useState((inicial?.opciones ?? []).join("\n"));
  const [permiteOtra, setPermiteOtra] = useState(inicial?.permiteOtra ?? false);
  const [multiple, setMultiple] = useState(inicial?.seleccionMultiple ?? false);
  const [obligatoria, setObligatoria] = useState(inicial?.obligatoria ?? true);
  const [usaCondicion, setUsaCondicion] = useState(Boolean(inicial?.condicion));
  const [origenId, setOrigenId] = useState(
    inicial?.condicion?.preguntaId ?? origenes[0]?.id ?? "",
  );
  const [valor, setValor] = useState(inicial?.condicion?.valorEsperado ?? "");
  const [errores, setErrores] = useState<Record<string, string>>({});
  // Cuenta los intentos de guardar con errores, para llevar la vista al
  // primer campo con error cada vez (aunque el error sea el mismo).
  const [intentosConError, setIntentosConError] = useState(0);
  const refFormulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    refTexto.current?.focus();
  }, []);

  useEffect(() => {
    if (intentosConError === 0) return;
    const campo = refFormulario.current?.querySelector<HTMLElement>("[aria-invalid=\"true\"]");
    if (!campo) return;
    // Un grupo de opciones no recibe el foco: se enfoca la opción elegida.
    const destino =
      campo.getAttribute("role") === "radiogroup"
        ? (campo.querySelector<HTMLElement>("input:checked") ?? campo)
        : campo;
    const reducido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    destino.scrollIntoView?.({ behavior: reducido ? "auto" : "smooth", block: "center" });
    destino.focus({ preventScroll: true });
  }, [intentosConError]);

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
    if (formato) p.formato = formato;
    if (tipo === "lista_opciones") {
      if (fuente === "preparada") p.listaPredefinida = lista;
      else
        p.opciones = opcionesTexto
          .split("\n")
          .map((o) => o.trim())
          .filter(Boolean);
      if (permiteOtra) p.permiteOtra = true;
      if (multiple) p.seleccionMultiple = true;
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
      setIntentosConError((n) => n + 1);
      if (origenes.length > 0) elegirOrigen(origenes[0].id);
      else setUsaCondicion(false);
      return;
    }
    const resultado = esquemaPregunta.safeParse(armarPregunta());
    if (!resultado.success) {
      setErrores(erroresPorCampo(resultado.error));
      setIntentosConError((n) => n + 1);
      return;
    }
    setErrores({});
    alGuardar(resultado.data);
  }

  return (
    <form
      ref={refFormulario}
      aria-label={inicial ? "Editar pregunta" : "Nueva pregunta"}
      noValidate
      onSubmit={enviar}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          alCancelar();
        }
      }}
      className="flex flex-col gap-6"
    >
      <Input
        ref={refTexto}
        label="Texto de la pregunta"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        error={errores.texto}
      />

      <div className="flex flex-col gap-3">
        <p id={`${idBase}-tipo`} className="text-base font-semibold text-texto">
          Tipo de pregunta
        </p>
        <div
          role="radiogroup"
          aria-labelledby={`${idBase}-tipo`}
          aria-describedby={errores.formato ? `${idBase}-tipo-error` : undefined}
          aria-invalid={errores.formato ? true : undefined}
          className="grid gap-3 sm:grid-cols-2"
        >
          {OPCIONES_TIPO.map((o) => (
            <OpcionTarjeta
              key={o.clave}
              name={`${idBase}-tipo`}
              value={o.clave}
              label={o.etiqueta}
              checked={clave === o.clave}
              onChange={() => setClave(o.clave)}
            />
          ))}
        </div>
        {errores.formato && (
          <p id={`${idBase}-tipo-error`} className="text-sm font-medium text-peligro">
            {errores.formato}
          </p>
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
          <Casilla
            label="Permitir varias respuestas (casillas para marcar)"
            checked={multiple}
            onChange={(e) => setMultiple(e.target.checked)}
          />
        </fieldset>
      )}

      <div className="flex flex-col gap-4 border-t border-borde-suave pt-6">
        <Interruptor
          label="Mostrar solo si…"
          descripcion={
            origenes.length === 0
              ? "Para usarlo, agrega antes una pregunta de Sí o no o de lista."
              : "Condiciona esta pregunta a la respuesta de otra"
          }
          activo={usaCondicion}
          disabled={origenes.length === 0}
          alCambiar={activarCondicion}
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
              label="Respuesta esperada"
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

      <Interruptor
        label="Obligatoria"
        descripcion="El cliente debe completar esta pregunta"
        activo={obligatoria}
        alCambiar={setObligatoria}
      />

      <div className="grid grid-cols-[2fr_3fr] gap-3">
        <Button variante="secundario" onClick={alCancelar}>
          Cancelar
        </Button>
        <Button type="submit">Guardar pregunta</Button>
      </div>
    </form>
  );
}
