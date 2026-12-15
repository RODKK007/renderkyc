import {
  formularioParaEntregar,
  preguntasEnOrden,
  puedeSerOrigen,
  valoresPosibles,
} from "./condiciones";
import type { Formulario, Pregunta, Seccion } from "./schema";

/**
 * Operaciones del editor: funciones puras que devuelven un formulario nuevo
 * (nunca modifican el recibido) y que lo dejan siempre válido según el
 * modelo. Las que pueden afectar a otras preguntas devuelven un `aviso` en
 * lenguaje simple para mostrarle al usuario.
 */
export interface Resultado {
  formulario: Formulario;
  aviso?: string;
}

export type Direccion = "arriba" | "abajo";

const tocar = (f: Formulario, secciones: Seccion[] = f.secciones): Formulario => ({
  ...f,
  secciones,
  actualizadoEn: new Date().toISOString(),
});

const listaDeTextos = (preguntas: Pregunta[]) =>
  preguntas.map((p) => `«${p.texto}»`).join(", ");

function mover<T>(lista: T[], indice: number, direccion: Direccion): T[] | null {
  const destino = direccion === "arriba" ? indice - 1 : indice + 1;
  if (indice < 0 || destino < 0 || destino >= lista.length) return null;
  const copia = [...lista];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

/**
 * Quita las condiciones que ya no tienen sentido: su pregunta de origen no
 * existe antes, ya no es de Sí/No o lista, o ya no ofrece la respuesta
 * esperada. Devuelve las preguntas afectadas.
 */
function limpiarCondiciones(f: Formulario): { formulario: Formulario; afectadas: Pregunta[] } {
  const anteriores = new Map<string, Pregunta>();
  const afectadas: Pregunta[] = [];
  const secciones = f.secciones.map((s) => ({
    ...s,
    preguntas: s.preguntas.map((p) => {
      let resultado = p;
      if (p.condicion) {
        const origen = anteriores.get(p.condicion.preguntaId);
        const sigueValida =
          origen &&
          puedeSerOrigen(origen) &&
          valoresPosibles(origen).includes(p.condicion.valorEsperado);
        if (!sigueValida) {
          resultado = { ...p };
          delete resultado.condicion;
          afectadas.push(p);
        }
      }
      anteriores.set(resultado.id, resultado);
      return resultado;
    }),
  }));
  return { formulario: { ...f, secciones }, afectadas };
}

/** Primera condición que apunta a una pregunta que no va antes, si la hay. */
function problemaDeOrden(f: Formulario): string | undefined {
  const todas = new Map(preguntasEnOrden(f).map((p) => [p.id, p]));
  const vistas = new Set<string>();
  for (const p of preguntasEnOrden(f)) {
    if (p.condicion && !vistas.has(p.condicion.preguntaId)) {
      const origen = todas.get(p.condicion.preguntaId);
      const deQue = origen ? `«${origen.texto}»` : "otra pregunta";
      return `«${p.texto}» se muestra según la respuesta a ${deQue}, así que tiene que ir después de esa pregunta. Mueve primero ${deQue} o quita «Mostrar solo si…» de «${p.texto}».`;
    }
    vistas.add(p.id);
  }
  return undefined;
}

function conLimpieza(f: Formulario, motivo: string): Resultado {
  const { formulario, afectadas } = limpiarCondiciones(f);
  return afectadas.length
    ? {
        formulario,
        aviso: `Estas preguntas ya no tienen «Mostrar solo si…» y ahora se muestran siempre, ${motivo}: ${listaDeTextos(afectadas)}.`,
      }
    : { formulario };
}

function conOrdenValido(original: Formulario, nuevo: Formulario): Resultado {
  const aviso = problemaDeOrden(nuevo);
  return aviso ? { formulario: original, aviso } : { formulario: nuevo };
}

// --- Formulario y secciones -------------------------------------------------

export function renombrarFormulario(f: Formulario, titulo: string): Formulario {
  const limpio = titulo.trim();
  return limpio ? { ...tocar(f), titulo: limpio } : f;
}

export function agregarSeccion(f: Formulario, id: string, titulo = "Nueva sección"): Formulario {
  return tocar(f, [...f.secciones, { id, titulo, preguntas: [] }]);
}

export function renombrarSeccion(f: Formulario, seccionId: string, titulo: string): Formulario {
  const limpio = titulo.trim();
  if (!limpio) return f;
  return tocar(
    f,
    f.secciones.map((s) => (s.id === seccionId ? { ...s, titulo: limpio } : s)),
  );
}

export function eliminarSeccion(f: Formulario, seccionId: string): Resultado {
  return conLimpieza(
    tocar(f, f.secciones.filter((s) => s.id !== seccionId)),
    "porque dependían de una pregunta de la sección que eliminaste",
  );
}

/**
 * Oculta la sección (sin borrarla) o la vuelve a mostrar. Al ocultarla avisa
 * qué preguntas de otras secciones tampoco saldrán, porque dependen de ella.
 */
export function ocultarSeccion(f: Formulario, seccionId: string, oculta: boolean): Resultado {
  const seccion = f.secciones.find((s) => s.id === seccionId);
  if (!seccion || Boolean(seccion.oculta) === oculta) return { formulario: f };
  const nuevo = tocar(
    f,
    f.secciones.map((s) => {
      if (s.id !== seccionId) return s;
      if (oculta) return { ...s, oculta: true };
      const visible = { ...s };
      delete visible.oculta;
      return visible;
    }),
  );
  if (!oculta) return { formulario: nuevo };
  const antes = new Set(preguntasEnOrden(formularioParaEntregar(f)).map((p) => p.id));
  const despues = new Set(preguntasEnOrden(formularioParaEntregar(nuevo)).map((p) => p.id));
  const arrastradas = f.secciones
    .filter((s) => s.id !== seccionId)
    .flatMap((s) => s.preguntas)
    .filter((p) => antes.has(p.id) && !despues.has(p.id));
  return arrastradas.length
    ? {
        formulario: nuevo,
        aviso: `La sección «${seccion.titulo}» quedó oculta: no sale en la vista previa ni en las descargas. Estas preguntas de otras secciones tampoco saldrán, porque dependen de ella: ${listaDeTextos(arrastradas)}.`,
      }
    : { formulario: nuevo };
}

export function moverSeccion(f: Formulario, seccionId: string, direccion: Direccion): Resultado {
  const secciones = mover(f.secciones, f.secciones.findIndex((s) => s.id === seccionId), direccion);
  if (!secciones) return { formulario: f };
  return conOrdenValido(f, tocar(f, secciones));
}

// --- Preguntas ---------------------------------------------------------------

export function agregarPregunta(f: Formulario, seccionId: string, pregunta: Pregunta): Resultado {
  const nuevo = tocar(
    f,
    f.secciones.map((s) =>
      s.id === seccionId ? { ...s, preguntas: [...s.preguntas, pregunta] } : s,
    ),
  );
  return conLimpieza(nuevo, "porque la pregunta de la que dependían ya no está antes");
}

export function actualizarPregunta(f: Formulario, pregunta: Pregunta): Resultado {
  const nuevo = tocar(
    f,
    f.secciones.map((s) => ({
      ...s,
      preguntas: s.preguntas.map((p) => (p.id === pregunta.id ? pregunta : p)),
    })),
  );
  return conLimpieza(nuevo, "porque la respuesta de la que dependían ya no existe");
}

export function eliminarPregunta(f: Formulario, preguntaId: string): Resultado {
  return conLimpieza(
    tocar(
      f,
      f.secciones.map((s) => ({
        ...s,
        preguntas: s.preguntas.filter((p) => p.id !== preguntaId),
      })),
    ),
    "porque dependían de la que eliminaste",
  );
}

export function moverPregunta(f: Formulario, preguntaId: string, direccion: Direccion): Resultado {
  const seccion = f.secciones.find((s) => s.preguntas.some((p) => p.id === preguntaId));
  if (!seccion) return { formulario: f };
  const preguntas = mover(
    seccion.preguntas,
    seccion.preguntas.findIndex((p) => p.id === preguntaId),
    direccion,
  );
  if (!preguntas) return { formulario: f };
  return conOrdenValido(
    f,
    tocar(f, f.secciones.map((s) => (s.id === seccion.id ? { ...s, preguntas } : s))),
  );
}

/** Lleva la sección a la posición `indice` (arrastrar y soltar). */
export function moverSeccionA(f: Formulario, seccionId: string, indice: number): Resultado {
  const desde = f.secciones.findIndex((s) => s.id === seccionId);
  if (desde < 0) return { formulario: f };
  const hasta = Math.max(0, Math.min(indice, f.secciones.length - 1));
  if (desde === hasta) return { formulario: f };
  const secciones = [...f.secciones];
  const [movida] = secciones.splice(desde, 1);
  secciones.splice(hasta, 0, movida);
  return conOrdenValido(f, tocar(f, secciones));
}

/**
 * Lleva la pregunta a la sección `seccionDestinoId`, en la posición `indice`
 * (contada sin la pregunta movida). Puede ser otra sección.
 */
export function moverPreguntaA(
  f: Formulario,
  preguntaId: string,
  seccionDestinoId: string,
  indice: number,
): Resultado {
  const origen = f.secciones.find((s) => s.preguntas.some((p) => p.id === preguntaId));
  if (!origen || !f.secciones.some((s) => s.id === seccionDestinoId)) return { formulario: f };
  const pregunta = origen.preguntas.find((p) => p.id === preguntaId)!;

  const sinPregunta = f.secciones.map((s) =>
    s.id === origen.id ? { ...s, preguntas: s.preguntas.filter((p) => p.id !== preguntaId) } : s,
  );
  const secciones = sinPregunta.map((s) => {
    if (s.id !== seccionDestinoId) return s;
    const preguntas = [...s.preguntas];
    preguntas.splice(Math.max(0, Math.min(indice, preguntas.length)), 0, pregunta);
    return { ...s, preguntas };
  });

  const mismoLugar =
    origen.id === seccionDestinoId &&
    secciones.find((s) => s.id === origen.id)!.preguntas.every((p, i) => p === origen.preguntas[i]);
  if (mismoLugar) return { formulario: f };
  return conOrdenValido(f, tocar(f, secciones));
}
