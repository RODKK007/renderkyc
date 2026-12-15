"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button, Dialogo, Input, OpcionTarjeta } from "@/components/ui";
import type { AlmacenFormularios } from "@/lib/almacen/formularios";
import {
  crearFormulario,
  crearFormularioVacio,
} from "@/lib/template/default-kyc";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, TipoPersona } from "@/lib/template/schema";

/** Tiempo máximo de espera al guardar antes de avisar que algo anda mal. */
export const ESPERA_MAXIMA_CREAR_MS = 15_000;

type Inicio = "natural" | "juridica" | "vacio";

const INICIOS: { inicio: Inicio; titulo: string; descripcion: string }[] = [
  {
    inicio: "natural",
    titulo: "Plantilla de persona natural",
    descripcion:
      "6 secciones listas: datos personales, actividad económica, perfil financiero, PEP, perfil del inversionista y declaración.",
  },
  {
    inicio: "juridica",
    titulo: "Plantilla de persona jurídica",
    descripcion:
      "Datos de la empresa, actividad económica, representante legal y declaración, para completar.",
  },
  {
    inicio: "vacio",
    titulo: "Formulario en blanco",
    descripcion: "Sin secciones ni preguntas: lo armas desde cero.",
  },
];

const NOMBRE_SUGERIDO: Record<Inicio, string> = {
  natural: "KYC persona natural",
  juridica: "KYC persona jurídica",
  vacio: "",
};

const MENSAJE_ERROR =
  "No se pudo crear el formulario. Revisa tu conexión a internet e inténtalo de nuevo.";
const MENSAJE_DEMORA =
  "Crear el formulario está tardando más de lo normal. Revisa tu conexión a internet " +
  "e inténtalo de nuevo; si sigue igual, recarga la página.";

export interface DialogoCrearProps {
  abierto: boolean;
  almacen: AlmacenFormularios;
  alCerrar: () => void;
  /** Se llama cuando el formulario ya quedó guardado. */
  alCrear: (formulario: Formulario) => void;
  /** Se llama si el guardado termina después de haber avisado la demora. */
  alGuardarTarde?: () => void;
}

/**
 * Ventana «Crear nuevo formulario», en dos pasos: primero cómo empezar
 * (plantilla o en blanco) y enseguida el nombre del formulario.
 */
export function DialogoCrear(props: DialogoCrearProps) {
  return (
    <Dialogo
      abierto={props.abierto}
      titulo="Crear nuevo formulario"
      subtitulo="Podrás cambiar todas las secciones y preguntas después."
      alCerrar={props.alCerrar}
    >
      {/* Se monta de nuevo cada vez que se abre: siempre empieza en el paso 1. */}
      <PasosCrear {...props} />
    </Dialogo>
  );
}

function PasosCrear({ almacen, alCrear, alGuardarTarde }: DialogoCrearProps) {
  const [inicio, setInicio] = useState<Inicio | null>(null);
  const [nombre, setNombre] = useState("");
  const [tipoVacio, setTipoVacio] = useState<TipoPersona>("natural");
  const [errorNombre, setErrorNombre] = useState<string>();
  const [error, setError] = useState<string>();
  const [creando, setCreando] = useState(false);
  // Id del formulario que se está guardando: al reintentar se reusa, así un
  // guardado que termina tarde no deja un formulario repetido.
  const idPendiente = useRef<string | null>(null);
  const montado = useRef(true);
  const refForm = useRef<HTMLFormElement>(null);
  const refNombre = useRef<HTMLInputElement>(null);
  const refPrimera = useRef<HTMLButtonElement>(null);
  const id = useId();

  // Al cambiar de paso, el foco va al primer control del paso nuevo.
  const pasoMontado = useRef(false);
  useEffect(() => {
    if (!pasoMontado.current) {
      pasoMontado.current = true;
      return;
    }
    if (inicio) {
      refNombre.current?.focus();
      refNombre.current?.select();
    } else {
      refPrimera.current?.focus();
    }
  }, [inicio]);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // Tras un error o una demora, el foco vuelve a «Crear formulario» (que
  // estuvo deshabilitado mientras se guardaba) para poder reintentar.
  useEffect(() => {
    if (error) refForm.current?.querySelector<HTMLElement>("[type=submit]")?.focus();
  }, [error]);

  function elegir(nuevo: Inicio) {
    setInicio(nuevo);
    setNombre(NOMBRE_SUGERIDO[nuevo]);
    setErrorNombre(undefined);
    setError(undefined);
  }

  async function crear(evento: FormEvent) {
    evento.preventDefault();
    if (!inicio || creando) return;
    if (!nombre.trim()) {
      setErrorNombre("Escribe el nombre del formulario.");
      refNombre.current?.focus();
      return;
    }
    const armado =
      inicio === "vacio"
        ? crearFormularioVacio(tipoVacio, { titulo: nombre })
        : crearFormulario(inicio, { titulo: nombre });
    idPendiente.current ??= armado.id;
    const nuevo = { ...armado, id: idPendiente.current };

    setCreando(true);
    setError(undefined);
    // Si guardar no responde, se avisa y se puede volver a intentar en vez
    // de quedarse con los botones bloqueados.
    let resuelto = false;
    const demora = setTimeout(() => {
      if (resuelto) return;
      setCreando(false);
      setError(MENSAJE_DEMORA);
    }, ESPERA_MAXIMA_CREAR_MS);

    try {
      await almacen.guardar(nuevo);
      resuelto = true;
      clearTimeout(demora);
      setCreando(false);
      // Con la ventana cerrada (o la página ya oculta) solo se actualiza la lista.
      if (montado.current) alCrear(nuevo);
      else alGuardarTarde?.();
    } catch {
      resuelto = true;
      clearTimeout(demora);
      setCreando(false);
      setError(MENSAJE_ERROR);
    }
  }

  if (!inicio) {
    return (
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 text-lg font-semibold text-texto">
          ¿Cómo quieres empezar?
        </legend>
        {INICIOS.map((opcion, i) => (
          <OpcionInicio
            key={opcion.inicio}
            ref={i === 0 ? refPrimera : undefined}
            titulo={opcion.titulo}
            descripcion={opcion.descripcion}
            alElegir={() => elegir(opcion.inicio)}
          />
        ))}
      </fieldset>
    );
  }

  const elegido = INICIOS.find((o) => o.inicio === inicio)!;
  return (
    <form ref={refForm} noValidate onSubmit={crear} className="flex flex-col gap-5">
      <p className="text-base text-texto-suave">
        Empiezas con: <strong className="text-texto">{elegido.titulo}</strong>
      </p>
      <Input
        ref={refNombre}
        label="Nombre del formulario"
        value={nombre}
        placeholder="Por ejemplo: KYC clientes nuevos 2027"
        onChange={(e) => {
          setNombre(e.target.value);
          if (errorNombre) setErrorNombre(undefined);
        }}
        error={errorNombre}
      />
      {inicio === "vacio" && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-base font-semibold text-texto">
            ¿Para qué tipo de cliente es?
          </legend>
          {(["natural", "juridica"] as const).map((tipo) => (
            <OpcionTarjeta
              key={tipo}
              name={`${id}-tipo`}
              label={ETIQUETAS_PERSONA[tipo]}
              checked={tipoVacio === tipo}
              onChange={() => setTipoVacio(tipo)}
            />
          ))}
        </fieldset>
      )}
      {error && (
        <p role="alert" className="text-base font-medium text-peligro">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          variante="secundario"
          disabled={creando}
          onClick={() => {
            setInicio(null);
            setError(undefined);
          }}
        >
          Volver
        </Button>
        <Button type="submit" disabled={creando}>
          {creando ? "Creando…" : "Crear formulario"}
        </Button>
      </div>
    </form>
  );
}

function OpcionInicio({
  ref,
  titulo,
  descripcion,
  alElegir,
}: {
  ref?: React.Ref<HTMLButtonElement>;
  titulo: string;
  descripcion: string;
  alElegir: () => void;
}) {
  const id = useId();
  return (
    <button
      ref={ref}
      type="button"
      aria-labelledby={`${id}-t`}
      aria-describedby={`${id}-d`}
      onClick={alElegir}
      className={
        "flex flex-col gap-1 rounded-[10px] border border-borde-medio p-5 text-left hover:border-borde " +
        "hover:bg-fondo-vista " +
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
      }
    >
      <span id={`${id}-t`} className="text-lg font-semibold text-texto">
        {titulo}
      </span>
      <span id={`${id}-d`} className="text-base text-texto-suave">
        {descripcion}
      </span>
    </button>
  );
}
