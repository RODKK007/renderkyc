"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Button,
  DialogoConfirmar,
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
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario } from "@/lib/template/schema";
import { haceCuanto } from "@/lib/tiempo";
import { DialogoDescarga } from "@/components/exportar/DialogoDescarga";
import { DialogoCrear } from "./DialogoCrear";
import { BotonRecorrido } from "@/components/recorrido/BotonRecorrido";
import { RecorridoGuiado } from "@/components/recorrido/RecorridoGuiado";
import { useRecorrido } from "@/components/recorrido/usarRecorrido";
import { PASOS_FORMULARIOS } from "@/lib/recorrido/pasos";

const ID_CREAR = "btn-crear-formulario";

const accion =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-base text-texto " +
  "hover:bg-gris-claro " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco";

export function ListaFormularios({
  almacen = almacenApp(),
  recorridoInicial = false,
}: {
  almacen?: AlmacenFormularios;
  /** Mostrar el recorrido guiado solo, la primera vez que se entra. */
  recorridoInicial?: boolean;
}) {
  const router = useRouter();
  const [formularios, setFormularios] = useState<Formulario[] | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [error, setError] = useState<string>();
  const [porEliminar, setPorEliminar] = useState<Formulario | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [enfocarCrear, setEnfocarCrear] = useState(0);
  const refArchivo = useRef<HTMLInputElement>(null);
  const recorrido = useRecorrido("formularios", {
    automatico: recorridoInicial,
    listo: formularios !== null,
  });

  // Tras eliminar, la tarjeta ya no existe: el foco pasa a «Crear nuevo formulario».
  useEffect(() => {
    if (enfocarCrear > 0) document.getElementById(ID_CREAR)?.focus();
  }, [enfocarCrear]);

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

  function abrirCreado(nuevo: Formulario) {
    // La página puede quedar guardada al ir y volver: se deja lista para
    // crear otro, sin botones bloqueados.
    setEligiendo(false);
    router.push(`/formularios/${nuevo.id}`);
  }

  /** El guardado terminó después del aviso de demora: se muestra en la lista. */
  function actualizarLista() {
    almacen.listar().then(setFormularios, () => {});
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

  async function confirmarEliminacion() {
    if (!porEliminar) return;
    setError(undefined);
    setEliminando(true);
    try {
      await almacen.eliminar(porEliminar.id);
      setFormularios(await almacen.listar());
      setPorEliminar(null);
      setEnfocarCrear((n) => n + 1);
    } catch {
      setPorEliminar(null);
      setError("No se pudo eliminar el formulario. Inténtalo de nuevo.");
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-texto sm:text-4xl">Mis formularios</h1>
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
          <BotonRecorrido onClick={recorrido.iniciar} />
          <Button
            variante="secundario"
            data-recorrido="cargar"
            onClick={() => refArchivo.current?.click()}
          >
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
          <Button id={ID_CREAR} data-recorrido="crear" onClick={() => setEligiendo(true)}>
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
        <section className="flex flex-col items-center rounded-2xl border border-dashed border-borde bg-superficie px-8 py-12 text-center">
          <h2 className="text-xl font-semibold text-texto">
            Todavía no tienes formularios
          </h2>
          <p className="mt-1 text-base text-texto-suave">
            Usa «Crear nuevo formulario» para empezar desde una plantilla base o
            en blanco, o «Cargar plantilla» si tienes una copia guardada.
          </p>
        </section>
      ) : (
        <ul
          aria-label="Formularios guardados"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {formularios.map((f, i) => (
            <TarjetaFormulario
              key={f.id}
              formulario={f}
              primera={i === 0}
              alEliminar={() => {
                setError(undefined);
                setPorEliminar(f);
              }}
            />
          ))}
        </ul>
      )}

      <DialogoCrear
        abierto={eligiendo}
        almacen={almacen}
        alCerrar={() => setEligiendo(false)}
        alCrear={abrirCreado}
        alGuardarTarde={actualizarLista}
      />

      {recorrido.abierto && (
        <RecorridoGuiado
          titulo="Recorrido por tus formularios"
          pasos={PASOS_FORMULARIOS}
          alCerrar={recorrido.cerrar}
        />
      )}

      <DialogoConfirmar
        abierto={porEliminar !== null}
        titulo={`¿Eliminar el formulario «${porEliminar?.titulo ?? ""}»?`}
        textoConfirmar="Eliminar formulario"
        textoOcupado="Eliminando…"
        ocupado={eliminando}
        alConfirmar={confirmarEliminacion}
        alCancelar={() => setPorEliminar(null)}
      >
        <p>
          Se borrará de tu cuenta con todas sus secciones y preguntas. Esto no
          se puede deshacer.
        </p>
        <p className="text-texto-suave">
          Si quieres guardar una copia, cancela, usa «Descargar» y elige
          «Copia de la plantilla».
        </p>
      </DialogoConfirmar>
    </div>
  );
}

function TarjetaFormulario({
  formulario: f,
  primera,
  alEliminar,
}: {
  formulario: Formulario;
  /** La primera tarjeta es la que señala el recorrido guiado. */
  primera: boolean;
  alEliminar: () => void;
}) {
  const [descargando, setDescargando] = useState(false);
  return (
    <li
      data-recorrido={primera ? "tarjeta" : undefined}
      className="flex flex-col rounded-xl border border-borde-medio bg-superficie p-6 shadow-xs transition-shadow hover:shadow-md">
      <div className="flex flex-col items-start gap-2 border-b border-borde-suave pb-4">
        <Insignia>{ETIQUETAS_PERSONA[f.tipoPersona]}</Insignia>
        <h2 className="text-xl font-semibold tracking-tight break-words text-texto">{f.titulo}</h2>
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
