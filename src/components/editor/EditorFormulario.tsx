"use client";

import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { VistaPrevia } from "@/components/preview/VistaPrevia";
import { Button } from "@/components/ui";
import { generarId } from "@/lib/id";
import { almacenNavegador, type AlmacenFormularios } from "@/lib/almacen/formularios";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import * as op from "@/lib/template/operaciones";
import type { Formulario } from "@/lib/template/schema";
import { CampoNombre } from "./CampoNombre";
import { EditorSeccion, type AccionesSeccion, type Edicion } from "./EditorSeccion";
import { estadoInicial, reducirEditor } from "./estado";
import { idBoton } from "./TarjetaPregunta";

const ESPERA_GUARDADO_MS = 500;
const RENOMBRAR_FORMULARIO = "formulario";
const ID_AVISO = "aviso-editor";

const enlaceVolver =
  "inline-flex min-h-11 items-center text-base font-semibold text-primario underline " +
  "underline-offset-4 hover:text-primario-hover " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco";

export interface EditorFormularioProps {
  id: string;
  almacen?: AlmacenFormularios;
}

export function EditorFormulario({ id, almacen = almacenNavegador() }: EditorFormularioProps) {
  const [estado, dispatch] = useReducer(reducirEditor, estadoInicial);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  /** Id de la sección (o "formulario") cuyo nombre se está cambiando. */
  const [renombrando, setRenombrando] = useState<string | null>(null);

  // Foco a mover después del próximo render (al cerrar un formulario o mover algo).
  const focoPendiente = useRef<string | null>(null);
  useEffect(() => {
    if (focoPendiente.current) {
      document.getElementById(focoPendiente.current)?.focus();
      focoPendiente.current = null;
    }
  });

  // Cada aviso nuevo recibe el foco (así se ve aunque se esté más abajo en la
  // página); al cerrarlo, el foco vuelve a donde estaba.
  const volverTrasAviso = useRef<string | null>(null);
  useEffect(() => {
    if (estado.avisoId === 0) return;
    volverTrasAviso.current = document.activeElement?.id || null;
    document.getElementById(ID_AVISO)?.focus();
  }, [estado.avisoId]);

  // Cargar el formulario.
  useEffect(() => {
    let vigente = true;
    almacen.obtener(id).then(
      (f) => vigente && dispatch({ tipo: "cargar", formulario: f }),
      () => vigente && dispatch({ tipo: "cargar", formulario: null }),
    );
    return () => {
      vigente = false;
    };
  }, [almacen, id]);

  // Guardado automático: espera una pausa corta después del último cambio.
  const porGuardar = useRef<{ formulario: Formulario; version: number } | null>(null);
  const guardar = useCallback(() => {
    const pendiente = porGuardar.current;
    if (!pendiente) return;
    porGuardar.current = null;
    almacen.guardar(pendiente.formulario).then(
      () => dispatch({ tipo: "guardado", version: pendiente.version }),
      () => dispatch({ tipo: "error_guardado" }),
    );
  }, [almacen]);

  useEffect(() => {
    if (!estado.formulario || estado.version === estado.versionGuardada) return;
    porGuardar.current = { formulario: estado.formulario, version: estado.version };
    const espera = setTimeout(guardar, ESPERA_GUARDADO_MS);
    return () => clearTimeout(espera);
  }, [estado.formulario, estado.version, estado.versionGuardada, guardar]);

  // Si se cierra la pestaña o se sale del editor, guardar lo pendiente ya.
  useEffect(() => {
    window.addEventListener("pagehide", guardar);
    return () => {
      window.removeEventListener("pagehide", guardar);
      guardar();
    };
  }, [guardar]);

  const cambiar = (cambio: (f: Formulario) => Formulario | op.Resultado) =>
    dispatch({ tipo: "cambiar", cambio });

  const enfocar = (idElemento: string) => {
    focoPendiente.current = idElemento;
  };

  const acciones: AccionesSeccion = {
    empezarRenombrar: (seccionId) => {
      setEdicion(null);
      setRenombrando(seccionId);
    },
    terminarRenombrar: (seccionId, nombre) => {
      if (nombre !== undefined) cambiar((f) => op.renombrarSeccion(f, seccionId, nombre));
      setRenombrando(null);
      enfocar(idBoton("nombre", seccionId));
    },
    moverSeccion: (seccionId, direccion) => {
      cambiar((f) => op.moverSeccion(f, seccionId, direccion));
      enfocar(idBoton(direccion === "arriba" ? "subir" : "bajar", seccionId));
    },
    eliminarSeccion: (seccion) => {
      const n = seccion.preguntas.length;
      const detalle = n === 1 ? " y su pregunta" : n > 1 ? ` y sus ${n} preguntas` : "";
      if (!window.confirm(`¿Eliminar la sección «${seccion.titulo}»${detalle}? No se puede deshacer.`)) {
        return;
      }
      cambiar((f) => op.eliminarSeccion(f, seccion.id));
      enfocar("btn-agregar-seccion");
    },
    abrirNueva: (seccionId) => {
      setRenombrando(null);
      setEdicion({ tipo: "nueva", seccionId });
    },
    abrirEdicion: (preguntaId) => {
      setRenombrando(null);
      setEdicion({ tipo: "editar", preguntaId });
    },
    cerrarEdicion: (focoEn) => {
      setEdicion(null);
      enfocar(focoEn);
    },
    guardarPregunta: (seccionId, pregunta, esNueva) => {
      cambiar((f) =>
        esNueva ? op.agregarPregunta(f, seccionId, pregunta) : op.actualizarPregunta(f, pregunta),
      );
      setEdicion(null);
      enfocar(idBoton("editar", pregunta.id));
    },
    moverPregunta: (pregunta, direccion) => {
      cambiar((f) => op.moverPregunta(f, pregunta.id, direccion));
      enfocar(idBoton(direccion === "arriba" ? "subir" : "bajar", pregunta.id));
    },
    eliminarPregunta: (pregunta) => {
      if (!window.confirm(`¿Eliminar la pregunta «${pregunta.texto}»? No se puede deshacer.`)) return;
      if (edicion?.tipo === "editar" && edicion.preguntaId === pregunta.id) setEdicion(null);
      const seccion = estado.formulario?.secciones.find((s) =>
        s.preguntas.some((p) => p.id === pregunta.id),
      );
      cambiar((f) => op.eliminarPregunta(f, pregunta.id));
      // El botón eliminado desaparece: el foco pasa a «Agregar pregunta» de la sección.
      if (seccion) enfocar(idBoton("agregar", seccion.id));
    },
  };

  function agregarSeccion() {
    const nuevaId = generarId();
    cambiar((f) => op.agregarSeccion(f, nuevaId));
    setEdicion(null);
    setRenombrando(nuevaId);
  }

  if (!estado.cargado) {
    return <p className="text-base text-texto-suave">Cargando formulario…</p>;
  }

  const formulario = estado.formulario;
  if (!formulario) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-3xl font-bold text-texto">No encontramos este formulario</h1>
        <p className="text-base text-texto-suave">
          Puede que se haya eliminado o que se haya creado en otro navegador.
        </p>
        <Link href="/formularios" className={enlaceVolver}>
          ← Volver a mis formularios
        </Link>
      </div>
    );
  }

  const textoEstado = estado.errorGuardado
    ? "No se pudieron guardar los cambios. Se volverá a intentar con el próximo cambio."
    : estado.version !== estado.versionGuardada
      ? "Guardando…"
      : estado.version > 0
        ? "Cambios guardados"
        : "Los cambios se guardan solos.";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link href="/formularios" className={`${enlaceVolver} self-start`}>
          ← Volver a mis formularios
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-texto">{formulario.titulo}</h1>
          <Button
            id={idBoton("nombre", RENOMBRAR_FORMULARIO)}
            variante="secundario"
            className="px-3"
            aria-label="Cambiar nombre del formulario"
            onClick={() => {
              setEdicion(null);
              setRenombrando(RENOMBRAR_FORMULARIO);
            }}
          >
            Cambiar nombre
          </Button>
        </div>
        {renombrando === RENOMBRAR_FORMULARIO && (
          <CampoNombre
            label="Nombre del formulario"
            inicial={formulario.titulo}
            mensajeVacio="Escribe el nombre del formulario."
            alGuardar={(n) => {
              cambiar((f) => op.renombrarFormulario(f, n));
              setRenombrando(null);
              enfocar(idBoton("nombre", RENOMBRAR_FORMULARIO));
            }}
            alCancelar={() => {
              setRenombrando(null);
              enfocar(idBoton("nombre", RENOMBRAR_FORMULARIO));
            }}
          />
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <p className="text-base font-semibold text-texto-suave">
            {ETIQUETAS_PERSONA[formulario.tipoPersona]}
          </p>
          <p
            role="status"
            className={`text-base ${estado.errorGuardado ? "font-semibold text-peligro" : "text-texto-suave"}`}
          >
            {textoEstado}
          </p>
        </div>
      </header>

      {estado.aviso && (
        <div
          id={ID_AVISO}
          role="alert"
          tabIndex={-1}
          className={
            "flex scroll-mt-6 flex-wrap items-center justify-between gap-3 rounded-lg border-2 " +
            "border-peligro bg-peligro-claro p-4 " +
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
          }
        >
          <p className="text-base font-medium text-texto">{estado.aviso}</p>
          <Button
            variante="secundario"
            onClick={() => {
              dispatch({ tipo: "cerrar_aviso" });
              enfocar(volverTrasAviso.current ?? "btn-agregar-seccion");
            }}
          >
            Entendido
          </Button>
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section aria-label="Secciones y preguntas" className="flex flex-col gap-5">
          {formulario.secciones.length === 0 && (
            <p className="text-base text-texto-suave">
              El formulario no tiene secciones. Agrega la primera.
            </p>
          )}
          {formulario.secciones.map((seccion, i) => (
            <EditorSeccion
              key={seccion.id}
              formulario={formulario}
              seccion={seccion}
              indice={i}
              edicion={edicion}
              renombrando={renombrando === seccion.id}
              acciones={acciones}
            />
          ))}
          <div>
            <Button id="btn-agregar-seccion" onClick={agregarSeccion}>
              <span aria-hidden="true">+</span> Agregar sección
            </Button>
          </div>
        </section>

        <section
          aria-label="Vista previa"
          tabIndex={0}
          className={
            "flex flex-col gap-3 rounded-xl lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto " +
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco"
          }
        >
          <p className="text-base text-texto-suave">
            <strong className="text-texto">Vista previa.</strong> Así se verá el formulario.
            Puedes probar las respuestas; no se guardan.
          </p>
          <VistaPrevia formulario={formulario} />
        </section>
      </div>
    </div>
  );
}
