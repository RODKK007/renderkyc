"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { VistaPrevia } from "@/components/preview/VistaPrevia";
import {
  Button,
  Dialogo,
  DialogoConfirmar,
  IconoDeshacer,
  IconoDescarga,
  IconoLapiz,
  IconoMas,
  IconoRehacer,
  Insignia,
} from "@/components/ui";
import { DialogoDescarga } from "@/components/exportar/DialogoDescarga";
import { Marca } from "@/components/Marca";
import { BotonRecorrido } from "@/components/recorrido/BotonRecorrido";
import { RecorridoGuiado } from "@/components/recorrido/RecorridoGuiado";
import { useRecorrido } from "@/components/recorrido/usarRecorrido";
import { PASOS_EDITOR } from "@/lib/recorrido/pasos";
import { generarId } from "@/lib/id";
import { almacenApp } from "@/lib/almacen/app";
import type { AlmacenFormularios } from "@/lib/almacen/formularios";
import { dependientesFueraDeSeccion, origenesPosibles } from "@/lib/template/condiciones";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import * as op from "@/lib/template/operaciones";
import type { Formulario, Pregunta, Seccion } from "@/lib/template/schema";
import { CampoNombre } from "./CampoNombre";
import {
  anuncios,
  coordenadasTeclado,
  focoTrasSoltar,
  deteccionColisiones,
  idArrastre,
  instrucciones,
  nombreArrastre,
  resolverArrastre,
} from "./arrastre";
import { BotonAgregar, BotonIcono } from "./botones";
import {
  EditorSeccion,
  type AccionesSeccion,
  type Edicion,
} from "./EditorSeccion";
import { FormularioPregunta } from "./FormularioPregunta";
import { estadoInicial, reducirEditor } from "./estado";
import { idBoton } from "./TarjetaPregunta";
import { Divisor } from "./Divisor";

// Ancho del panel de secciones (px), ajustable con el divisor.
const ANCHO_PANEL = { inicial: 544, min: 360, max: 960 };

const ESPERA_GUARDADO_MS = 500;
const RENOMBRAR_FORMULARIO = "formulario";
const ID_AVISO = "aviso-editor";

const enlaceVolver =
  "inline-flex min-h-11 items-center text-base font-semibold text-texto underline " +
  "underline-offset-4 hover:text-primario-hover " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-foco";

export interface EditorFormularioProps {
  id: string;
  almacen?: AlmacenFormularios;
  /** Mostrar el recorrido guiado solo, la primera vez que se entra. */
  recorridoInicial?: boolean;
}

export function EditorFormulario({
  id,
  almacen = almacenApp(),
  recorridoInicial = false,
}: EditorFormularioProps) {
  const [estado, dispatch] = useReducer(reducirEditor, estadoInicial);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  /** Id de la sección (o "formulario") cuyo nombre se está cambiando. */
  const [renombrando, setRenombrando] = useState<string | null>(null);
  const [anchoPanel, setAnchoPanel] = useState(ANCHO_PANEL.inicial);
  const [descargando, setDescargando] = useState(false);
  const [seccionPorEliminar, setSeccionPorEliminar] = useState<Seccion | null>(null);
  /** Secciones creadas en esta sesión del editor: empiezan desplegadas. */
  const [nuevas, setNuevas] = useState<ReadonlySet<string>>(new Set());
  const recorrido = useRecorrido("editor", {
    automatico: recorridoInicial,
    listo: estado.cargado && Boolean(estado.formulario),
  });

  // Foco a mover después del próximo render (al cerrar un formulario o mover algo).
  // Se da una lista: el primero que exista y no esté deshabilitado (p. ej. si
  // «Subir» quedó deshabilitado porque el elemento ya es el primero).
  const focoPendiente = useRef<string[] | null>(null);
  // Con la ventana de un aviso abierta, el foco que se pidió se guarda para
  // cuando se cierre (si no, se iría detrás de la ventana).
  const volverTrasAviso = useRef<string[] | null>(null);
  useEffect(() => {
    if (focoPendiente.current && estado.aviso) {
      volverTrasAviso.current = focoPendiente.current;
      focoPendiente.current = null;
    }
    if (focoPendiente.current) {
      const destino = focoPendiente.current
        .map((id) => document.getElementById(id))
        .find((el) => el && !(el as HTMLButtonElement).disabled);
      destino?.focus();
      focoPendiente.current = null;
    }
  });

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
  const porGuardar = useRef<{ formulario: Formulario; version: number } | null>(
    null,
  );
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
    porGuardar.current = {
      formulario: estado.formulario,
      version: estado.version,
    };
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

  const cambiar = (
    cambio: (f: Formulario) => Formulario | op.Resultado,
    descripcion?: string,
  ) => dispatch({ tipo: "cambiar", cambio, descripcion });

  const deshacer = useCallback(() => dispatch({ tipo: "deshacer" }), []);
  const rehacer = useCallback(() => dispatch({ tipo: "rehacer" }), []);

  // Atajos de teclado: Ctrl+Z deshace; Ctrl+Y o Ctrl+Mayús+Z rehace (Cmd en
  // Mac). No se usan mientras se escribe en un campo (ahí deshacen el texto)
  // ni con una ventana abierta.
  const hayVentana =
    Boolean(edicion) ||
    descargando ||
    renombrando !== null ||
    seccionPorEliminar !== null ||
    Boolean(estado.aviso) ||
    recorrido.abierto;
  useEffect(() => {
    if (hayVentana) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const objetivo = e.target as HTMLElement | null;
      if (objetivo?.closest("input, textarea, select, [contenteditable='true']")) return;
      const tecla = e.key.toLowerCase();
      const accion =
        tecla === "z" && !e.shiftKey
          ? deshacer
          : tecla === "y" || (tecla === "z" && e.shiftKey)
            ? rehacer
            : null;
      if (!accion) return;
      e.preventDefault();
      accion();
      // Si el elemento con el foco desaparece con el cambio, el foco va a
      // los botones Deshacer/Rehacer en vez de perderse.
      focoPendiente.current = [
        document.activeElement?.id ?? "",
        "btn-deshacer",
        "btn-rehacer",
      ];
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [hayVentana, deshacer, rehacer]);

  const enfocar = (...ids: string[]) => {
    focoPendiente.current = ids;
  };
  const flechas = (direccion: op.Direccion, id: string) =>
    direccion === "arriba"
      ? [idBoton("subir", id), idBoton("bajar", id)]
      : [idBoton("bajar", id), idBoton("subir", id)];

  const cerrarAviso = () => {
    dispatch({ tipo: "cerrar_aviso" });
    // Si la acción pidió llevar el foco a algún lugar, va ahí; si no, la
    // ventana lo devuelve a donde estaba.
    if (volverTrasAviso.current) enfocar(...volverTrasAviso.current);
    volverTrasAviso.current = null;
  };

  const eliminarSeccionYa = (seccion: Seccion) => {
    cambiar(
      (f) => op.eliminarSeccion(f, seccion.id),
      `Se eliminó la sección «${seccion.titulo}».`,
    );
    enfocar("btn-agregar-seccion");
  };

  const acciones: AccionesSeccion = {
    empezarRenombrar: (seccionId) => {
      setEdicion(null);
      setRenombrando(seccionId);
    },
    terminarRenombrar: (seccionId, nombre) => {
      if (nombre !== undefined)
        cambiar((f) => op.renombrarSeccion(f, seccionId, nombre));
      setRenombrando(null);
      enfocar(idBoton("nombre", seccionId));
    },
    moverSeccion: (seccionId, direccion) => {
      cambiar((f) => op.moverSeccion(f, seccionId, direccion));
      enfocar(...flechas(direccion, seccionId), idBoton("plegar", seccionId));
    },
    eliminarSeccion: (seccion) => {
      // Solo se pregunta si se pierden preguntas; una sección vacía se borra
      // directo. En los dos casos se puede deshacer.
      if (seccion.preguntas.length > 0) setSeccionPorEliminar(seccion);
      else eliminarSeccionYa(seccion);
    },
    ocultarSeccion: (seccion) => {
      // Si otras preguntas dependen de esta sección, el aviso lo explica.
      cambiar((f) => op.ocultarSeccion(f, seccion.id, !seccion.oculta));
      enfocar(idBoton("ocultar", seccion.id));
    },
    abrirNueva: (seccionId) => {
      setRenombrando(null);
      setEdicion({ tipo: "nueva", seccionId });
    },
    abrirEdicion: (preguntaId) => {
      setRenombrando(null);
      setEdicion({ tipo: "editar", preguntaId });
    },
    moverPregunta: (pregunta, direccion) => {
      cambiar((f) => op.moverPregunta(f, pregunta.id, direccion));
      enfocar(
        ...flechas(direccion, pregunta.id),
        idBoton("editar", pregunta.id),
      );
    },
    eliminarPregunta: (pregunta) => {
      // Sin confirmación: se puede deshacer al momento.
      if (edicion?.tipo === "editar" && edicion.preguntaId === pregunta.id)
        setEdicion(null);
      const seccion = estado.formulario?.secciones.find((s) =>
        s.preguntas.some((p) => p.id === pregunta.id),
      );
      cambiar(
        (f) => op.eliminarPregunta(f, pregunta.id),
        `Se eliminó la pregunta «${pregunta.texto}».`,
      );
      // El botón eliminado desaparece: el foco pasa a «Agregar pregunta» de la sección.
      if (seccion) enfocar(idBoton("agregar", seccion.id));
    },
  };

  function guardarPregunta(
    seccionId: string,
    pregunta: Pregunta,
    esNueva: boolean,
  ) {
    cambiar((f) =>
      esNueva
        ? op.agregarPregunta(f, seccionId, pregunta)
        : op.actualizarPregunta(f, pregunta),
    );
    setEdicion(null);
    enfocar(idBoton("editar", pregunta.id));
  }

  // Arrastrar y soltar (mouse, toque y teclado). Una distancia mínima evita
  // que un clic en el asa cuente como arrastre.
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: coordenadasTeclado }),
  );

  function soltar({ active, over }: DragEndEvent) {
    const actual = estado.formulario;
    if (!actual) return;
    const resultado = resolverArrastre(actual, active.id, over?.id);
    // Sin cambio y sin aviso (soltó en el mismo lugar): no hay nada que guardar.
    if (resultado && (resultado.formulario !== actual || resultado.aviso)) {
      cambiar(() => resultado);
      // Si el elemento quedó en una sección plegada, su asa desaparece.
      enfocar(...focoTrasSoltar(resultado.formulario, active.id));
    }
  }

  function agregarSeccion() {
    const nuevaId = generarId();
    setNuevas((n) => new Set(n).add(nuevaId));
    cambiar((f) => op.agregarSeccion(f, nuevaId));
    setEdicion(null);
    setRenombrando(nuevaId);
  }

  if (!estado.cargado) {
    return (
      <p className="p-6 text-base text-texto-suave">Cargando formulario…</p>
    );
  }

  const formulario = estado.formulario;
  if (!formulario) {
    return (
      <div className="flex flex-col items-start gap-4 p-6">
        <h1 className="text-3xl font-bold text-texto">
          No encontramos este formulario
        </h1>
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
        : "Guardado automáticamente";

  const idsOcultas = new Set(
    formulario.secciones
      .filter((s) => s.oculta)
      .flatMap((s) => s.preguntas.map((p) => p.id)),
  );

  // Datos de la ventana de la pregunta (nueva o en edición).
  const seccionEdicion =
    edicion &&
    formulario.secciones.find((s) =>
      edicion.tipo === "nueva"
        ? s.id === edicion.seccionId
        : s.preguntas.some((p) => p.id === edicion.preguntaId),
    );
  const preguntaEdicion =
    edicion?.tipo === "editar"
      ? seccionEdicion?.preguntas.find((p) => p.id === edicion.preguntaId)
      : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-borde-suave bg-superficie/95 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-6 py-3">
          <Link
            href="/formularios"
            className="rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-foco"
          >
            <Marca tamano="chico" />
            <span className="sr-only">: volver a mis formularios</span>
          </Link>
          <span aria-hidden="true" className="text-xl text-decorativo-suave">
            /
          </span>
          <div
            data-recorrido="nombre"
            className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2"
          >
            <h1 className="min-w-0 text-lg font-semibold tracking-tight text-texto">
              {formulario.titulo}
            </h1>
            <BotonIcono
              id={idBoton("nombre", RENOMBRAR_FORMULARIO)}
              aria-label="Cambiar nombre del formulario"
              onClick={() => {
                setEdicion(null);
                setRenombrando(RENOMBRAR_FORMULARIO);
              }}
            >
              <IconoLapiz />
            </BotonIcono>
            <Insignia>{ETIQUETAS_PERSONA[formulario.tipoPersona]}</Insignia>
            <p
              role="status"
              className={
                "rounded-full px-3 py-0.5 text-sm " +
                (estado.errorGuardado
                  ? "border border-peligro bg-peligro-claro font-semibold text-peligro"
                  : "border border-borde-suave bg-fondo-vista text-texto-suave")
              }
            >
              {textoEstado}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <BotonRecorrido onClick={recorrido.iniciar} />
            <Button
              id="btn-deshacer"
              data-recorrido="deshacer"
              variante="secundario"
              disabled={estado.pasado.length === 0}
              onClick={() => {
                deshacer();
                // Si ya no queda nada que deshacer, el botón se apaga: el foco pasa a Rehacer.
                enfocar("btn-deshacer", "btn-rehacer");
              }}
              title="Deshacer el último cambio (Ctrl+Z)"
              aria-keyshortcuts="Control+Z Meta+Z"
            >
              <IconoDeshacer />
              Deshacer
            </Button>
            <Button
              id="btn-rehacer"
              variante="secundario"
              disabled={estado.futuro.length === 0}
              onClick={() => {
                rehacer();
                enfocar("btn-rehacer", "btn-deshacer");
              }}
              title="Rehacer lo que deshiciste (Ctrl+Y)"
              aria-keyshortcuts="Control+Y Meta+Shift+Z"
            >
              <IconoRehacer />
              Rehacer
            </Button>
            <Button data-recorrido="descargar" onClick={() => setDescargando(true)}>
              <IconoDescarga />
              Descargar
            </Button>
          </div>
        </div>
        {renombrando === RENOMBRAR_FORMULARIO && (
          <div className="px-6 pb-4">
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
          </div>
        )}
        {/* Siempre en la página (vacía si no hay nada que decir), para que los
            lectores de pantalla anuncien el texto cuando aparece. */}
        <div role="status">
          {estado.ultimoCambio && !estado.aviso && (
            <div className="px-6 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borde-medio bg-fondo-vista px-4 py-2">
                <p className="text-base text-texto">{estado.ultimoCambio}</p>
                <Button
                  variante="secundario"
                  aria-label="Deshacer la eliminación"
                  onClick={() => {
                    deshacer();
                    enfocar("btn-deshacer", "btn-rehacer");
                  }}
                >
                  <IconoDeshacer />
                  Deshacer
                </Button>
              </div>
            </div>
          )}
        </div>
      </header>

      <div
        className="grid flex-1 lg:grid-cols-[min(var(--ancho-panel),60vw)_auto_1fr]"
        style={{ "--ancho-panel": `${anchoPanel}px` } as CSSProperties}
      >
        <section
          aria-label="Secciones y preguntas"
          className="flex min-w-0 flex-col gap-3 p-6"
        >
          {formulario.secciones.length === 0 && (
            <p className="text-base text-texto-suave">
              El formulario no tiene secciones. Agrega la primera.
            </p>
          )}
          <DndContext
            sensors={sensores}
            collisionDetection={deteccionColisiones}
            onDragEnd={soltar}
            accessibility={{
              screenReaderInstructions: instrucciones,
              announcements: anuncios((id) => nombreArrastre(formulario, id)),
            }}
          >
            <SortableContext
              items={formulario.secciones.map((s) => idArrastre.seccion(s.id))}
              strategy={verticalListSortingStrategy}
            >
              {formulario.secciones.map((seccion, i) => (
                <EditorSeccion
                  key={seccion.id}
                  formulario={formulario}
                  seccion={seccion}
                  indice={i}
                  renombrando={renombrando === seccion.id}
                  abiertaInicial={i === 0 || nuevas.has(seccion.id)}
                  acciones={acciones}
                />
              ))}
            </SortableContext>
          </DndContext>
          <BotonAgregar
            id="btn-agregar-seccion"
            data-recorrido="agregar-seccion"
            onClick={agregarSeccion}
          >
            <IconoMas />
            Agregar sección
          </BotonAgregar>
        </section>

        <Divisor
          ancho={anchoPanel}
          min={ANCHO_PANEL.min}
          max={ANCHO_PANEL.max}
          alCambiar={setAnchoPanel}
        />

        <section
          aria-label="Vista previa"
          data-recorrido="vista-previa"
          tabIndex={0}
          className={
            "bg-fondo-vista p-6 lg:p-12 " +
            "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-foco"
          }
        >
          {/* Fija al costado (con su propio desplazamiento) mientras se edita. */}
          <div className="mx-auto max-w-3xl lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <VistaPrevia formulario={formulario} />
          </div>
        </section>
      </div>

      <DialogoDescarga
        abierto={descargando}
        formulario={formulario}
        alCerrar={() => setDescargando(false)}
      />

      {recorrido.abierto && (
        <RecorridoGuiado
          titulo="Recorrido del editor"
          pasos={PASOS_EDITOR}
          alCerrar={recorrido.cerrar}
        />
      )}

      <Dialogo
        key={estado.avisoId}
        abierto={Boolean(estado.aviso)}
        titulo={estado.avisoDeshacible ? "Revisa este cambio" : "No se puede hacer este cambio"}
        rol="alertdialog"
        idDescripcion={ID_AVISO}
        ancho="max-w-lg"
        alCerrar={cerrarAviso}
      >
        <p id={ID_AVISO} className="text-base text-texto">
          {estado.aviso}
        </p>
        <div className="mt-8 flex flex-wrap justify-end gap-3">
          {estado.avisoDeshacible && (
            <Button
              variante="secundario"
              aria-label="Deshacer este cambio"
              onClick={() => {
                volverTrasAviso.current = null;
                deshacer();
                enfocar("btn-deshacer", "btn-rehacer");
              }}
            >
              <IconoDeshacer />
              Deshacer
            </Button>
          )}
          <Button data-autofocus onClick={cerrarAviso}>
            Entendido
          </Button>
        </div>
      </Dialogo>

      <DialogoConfirmar
        abierto={seccionPorEliminar !== null}
        titulo={`¿Eliminar la sección «${seccionPorEliminar?.titulo ?? ""}»?`}
        textoConfirmar="Eliminar sección"
        alConfirmar={() => {
          if (seccionPorEliminar) eliminarSeccionYa(seccionPorEliminar);
          setSeccionPorEliminar(null);
        }}
        alCancelar={() => setSeccionPorEliminar(null)}
      >
        {seccionPorEliminar && (
          <TextoEliminarSeccion formulario={formulario} seccion={seccionPorEliminar} />
        )}
      </DialogoConfirmar>

      <Dialogo
        abierto={Boolean(seccionEdicion)}
        titulo={
          edicion?.tipo === "editar" ? "Editar pregunta" : "Nueva pregunta"
        }
        subtitulo={
          seccionEdicion ? `Sección: ${seccionEdicion.titulo}` : undefined
        }
        alCerrar={() => setEdicion(null)}
      >
        {seccionEdicion && (
          <FormularioPregunta
            key={preguntaEdicion?.id ?? "nueva"}
            inicial={preguntaEdicion}
            origenes={origenesPosibles(
              formulario,
              preguntaEdicion
                ? { preguntaId: preguntaEdicion.id }
                : { seccionId: seccionEdicion.id },
            ).filter(
              // Una pregunta de una sección oculta no se puede responder: no
              // se ofrece como origen (salvo si ya era el de esta pregunta).
              (p) =>
                !idsOcultas.has(p.id) ||
                p.id === preguntaEdicion?.condicion?.preguntaId,
            )}
            alGuardar={(p) =>
              guardarPregunta(seccionEdicion.id, p, !preguntaEdicion)
            }
            alCancelar={() => setEdicion(null)}
          />
        )}
      </Dialogo>
    </div>
  );
}

/** Qué se pierde al eliminar una sección, para la ventana de confirmación. */
function TextoEliminarSeccion({
  formulario,
  seccion,
}: {
  formulario: Formulario;
  seccion: Seccion;
}) {
  const n = seccion.preguntas.length;
  const dependientes = dependientesFueraDeSeccion(formulario, seccion.id);
  const lista = dependientes.map((p) => `«${p.texto}»`).join(", ");
  return (
    <>
      <p>
        {n === 1
          ? "También se eliminará su pregunta."
          : `También se eliminarán sus ${n} preguntas.`}
      </p>
      {dependientes.length > 0 && (
        <p>
          {dependientes.length === 1
            ? `Esta pregunta de otra sección depende de ella y pasará a mostrarse siempre: ${lista}.`
            : `Estas preguntas de otras secciones dependen de ella y pasarán a mostrarse siempre: ${lista}.`}
        </p>
      )}
      <p className="text-texto-suave">
        Si te equivocas, puedes recuperarla con «Deshacer». Si solo quieres
        que no salga en el formulario, puedes ocultarla en vez de eliminarla.
      </p>
    </>
  );
}
