"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import {
  Button,
  Dialogo,
  IconoDescarga,
  IconoLapiz,
  IconoMas,
  IconoOjo,
  IconoPapelera,
  Insignia,
} from "@/components/ui";
import { almacenApp } from "@/lib/almacen/app";
import type { AlmacenFormularios } from "@/lib/almacen/formularios";
import { importarPlantilla, MAX_BYTES_PLANTILLA } from "@/lib/export/json";
import { crearFormulario } from "@/lib/template/default-kyc";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, TipoPersona } from "@/lib/template/schema";
import { haceCuanto } from "@/lib/tiempo";
import { DialogoDescarga } from "@/components/exportar/DialogoDescarga";

const accion =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-base text-texto " +
  "hover:bg-gris-claro " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco";

const TIPOS: { tipo: TipoPersona; descripcion: string }[] = [
  {
    tipo: "natural",
    descripcion:
      "Plantilla base de 6 secciones: datos personales, actividad económica, perfil financiero, PEP, perfil del inversionista y declaración.",
  },
  {
    tipo: "juridica",
    descripcion:
      "Plantilla mínima con datos de la empresa, representante legal y declaración, para completar.",
  },
];

export function ListaFormularios({
  almacen = almacenApp(),
}: {
  almacen?: AlmacenFormularios;
}) {
  const router = useRouter();
  const [formularios, setFormularios] = useState<Formulario[] | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string>();
  const refArchivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let vigente = true;
    almacen.listar().then(
      (lista) => vigente && setFormularios(lista),
      () => vigente && setFormularios([]),
    );
    return () => {
      vigente = false;
    };
  }, [almacen]);

  async function crear(tipo: TipoPersona) {
    setCreando(true);
    setError(undefined);
    const nuevo = crearFormulario(tipo);
    try {
      await almacen.guardar(nuevo);
      router.push(`/formularios/${nuevo.id}`);
    } catch {
      setEligiendo(false);
      setError("No se pudo crear el formulario. Inténtalo de nuevo.");
      setCreando(false);
    }
  }

  /** Carga una copia de una plantilla descargada antes y la abre. */
  async function cargarPlantilla(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    // Se limpia para poder elegir el mismo archivo otra vez.
    evento.target.value = "";
    if (!archivo) return;
    setError(undefined);
    // Se mira el tamaño antes de leerlo: un archivo enorme no es una plantilla.
    const resultado =
      archivo.size > MAX_BYTES_PLANTILLA
        ? ({ ok: false, error: "El archivo es demasiado grande para ser una plantilla." } as const)
        : importarPlantilla(await archivo.text());
    if (!resultado.ok) {
      setError(`No se pudo cargar «${archivo.name}»: ${resultado.error}`);
      return;
    }
    try {
      await almacen.guardar(resultado.formulario);
      router.push(`/formularios/${resultado.formulario.id}`);
    } catch {
      setError("No se pudo guardar la plantilla cargada. Inténtalo de nuevo.");
    }
  }

  async function eliminar(f: Formulario) {
    if (
      !window.confirm(
        `¿Eliminar el formulario «${f.titulo}»? No se puede deshacer.`,
      )
    )
      return;
    setError(undefined);
    try {
      await almacen.eliminar(f.id);
      setFormularios(await almacen.listar());
    } catch {
      setError("No se pudo eliminar el formulario. Inténtalo de nuevo.");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-3xl font-bold text-texto">Mis formularios</h1>
          <p className="text-lg text-texto-suave">
            Formularios KYC para personas naturales y jurídicas
          </p>
          <p className="mt-4 text-base text-texto-suave">
            Si es tu primera vez usando RenderKYC, crea tu primer formulario
            para empezar a recopilar información de tus clientes. Tus
            formularios se guardan en tu cuenta: puedes abrirlos desde
            cualquier equipo.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variante="secundario" onClick={() => refArchivo.current?.click()}>
            Cargar plantilla
          </Button>
          {/* El botón de arriba abre este selector de archivos. */}
          <input
            ref={refArchivo}
            type="file"
            accept=".json,application/json"
            aria-label="Elegir el archivo de la plantilla"
            tabIndex={-1}
            className="sr-only"
            onChange={cargarPlantilla}
          />
          <Button onClick={() => setEligiendo(true)}>
            <IconoMas />
            Crear nuevo formulario
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-base font-medium text-peligro">
          {error}
        </p>
      )}

      {formularios === null ? (
        <p className="text-base text-texto-suave">Cargando formularios…</p>
      ) : formularios.length === 0 ? (
        <section className="rounded-[10px] border border-dashed border-borde-medio p-8 text-center">
          <h2 className="text-xl font-semibold text-texto">
            Todavía no tienes formularios
          </h2>
          <p className="mt-1 text-base text-texto-suave">
            Usa «Crear nuevo formulario» para empezar desde una plantilla base,
            o «Cargar plantilla» si tienes una copia guardada.
          </p>
        </section>
      ) : (
        <ul
          aria-label="Formularios guardados"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {formularios.map((f) => (
            <TarjetaFormulario
              key={f.id}
              formulario={f}
              alEliminar={() => eliminar(f)}
            />
          ))}
        </ul>
      )}

      <Dialogo
        abierto={eligiendo}
        titulo="Crear nuevo formulario"
        subtitulo="Elige para qué tipo de cliente es. Podrás cambiar todas las secciones y preguntas."
        alCerrar={() => setEligiendo(false)}
      >
        <div className="flex flex-col gap-4">
          {TIPOS.map(({ tipo, descripcion }) => (
            <OpcionCrear
              key={tipo}
              titulo={ETIQUETAS_PERSONA[tipo]}
              descripcion={descripcion}
              disabled={creando}
              alElegir={() => crear(tipo)}
            />
          ))}
        </div>
      </Dialogo>
    </div>
  );
}

function OpcionCrear({
  titulo,
  descripcion,
  disabled,
  alElegir,
}: {
  titulo: string;
  descripcion: string;
  disabled: boolean;
  alElegir: () => void;
}) {
  const id = useId();
  return (
    <button
      type="button"
      aria-labelledby={`${id}-t`}
      aria-describedby={`${id}-d`}
      disabled={disabled}
      onClick={alElegir}
      className={
        "flex flex-col gap-1 rounded-[10px] border border-borde-medio p-5 text-left hover:border-borde " +
        "hover:bg-fondo-vista disabled:cursor-not-allowed disabled:opacity-60 " +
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

function TarjetaFormulario({
  formulario: f,
  alEliminar,
}: {
  formulario: Formulario;
  alEliminar: () => void;
}) {
  const [descargando, setDescargando] = useState(false);
  return (
    <li className="flex flex-col rounded-[10px] border border-borde-medio bg-superficie p-6">
      <div className="flex flex-col items-start gap-2 border-b border-borde-suave pb-4">
        <Insignia>{ETIQUETAS_PERSONA[f.tipoPersona]}</Insignia>
        <h2 className="text-xl font-semibold text-texto">{f.titulo}</h2>
        <p className="text-base text-texto-suave">
          {haceCuanto(f.actualizadoEn)}
        </p>
      </div>
      <div className="-mx-3 flex flex-wrap items-center justify-between gap-1 pt-3">
        <Link
          href={`/formularios/${f.id}`}
          aria-label={`Editar «${f.titulo}»`}
          className={accion}
        >
          <IconoLapiz />
          Editar
        </Link>
        <Link
          href={`/formularios/${f.id}/vista-previa`}
          aria-label={`Vista previa de «${f.titulo}»`}
          className={accion}
        >
          <IconoOjo />
          Vista previa
        </Link>
        <div className="flex items-center">
          <button
            type="button"
            aria-label={`Descargar «${f.titulo}»`}
            title="Descargar"
            onClick={() => setDescargando(true)}
            className={accion}
          >
            <IconoDescarga />
          </button>
          <button
            type="button"
            aria-label={`Eliminar «${f.titulo}»`}
            title="Eliminar"
            onClick={alEliminar}
            className={`${accion} text-peligro`}
          >
            <IconoPapelera />
          </button>
        </div>
      </div>
      <DialogoDescarga
        abierto={descargando}
        formulario={f}
        alCerrar={() => setDescargando(false)}
      />
    </li>
  );
}
