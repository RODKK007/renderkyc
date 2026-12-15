import type { Resultado } from "@/lib/template/operaciones";
import type { Formulario } from "@/lib/template/schema";

/** Estado del editor: el formulario y el control del guardado automático. */
export interface EstadoEditor {
  formulario: Formulario | null;
  cargado: boolean;
  /** Sube con cada cambio; el guardado registra qué versión quedó guardada. */
  version: number;
  versionGuardada: number;
  errorGuardado: boolean;
  aviso?: string;
  /** El aviso viene de un cambio que sí se hizo (se ofrece deshacerlo). */
  avisoDeshacible?: boolean;
  /** Sube con cada aviso nuevo (aunque repita el texto), para llevarle el foco. */
  avisoId: number;
  /** Versiones anteriores del formulario, para «Deshacer» (la última al final). */
  pasado: Formulario[];
  /** Versiones deshechas, para «Rehacer» (la próxima al final). */
  futuro: Formulario[];
  /** Qué hizo el último cambio (p. ej. qué se eliminó), para ofrecer deshacerlo. */
  ultimoCambio?: string;
}

/** Cuántos cambios se pueden deshacer. */
export const MAX_DESHACER = 50;

export type AccionEditor =
  | { tipo: "cargar"; formulario: Formulario | null }
  | {
      tipo: "cambiar";
      cambio: (f: Formulario) => Formulario | Resultado;
      /** Texto para ofrecer deshacer el cambio, p. ej. «Se eliminó la pregunta…». */
      descripcion?: string;
    }
  | { tipo: "deshacer" }
  | { tipo: "rehacer" }
  | { tipo: "guardado"; version: number }
  | { tipo: "error_guardado" }
  | { tipo: "cerrar_aviso" };

export const estadoInicial: EstadoEditor = {
  formulario: null,
  cargado: false,
  version: 0,
  versionGuardada: 0,
  errorGuardado: false,
  avisoId: 0,
  pasado: [],
  futuro: [],
};

/** Una versión anterior vuelve como un cambio nuevo, para que se guarde. */
const restaurar = (f: Formulario): Formulario => ({
  ...f,
  actualizadoEn: new Date().toISOString(),
});

export function reducirEditor(estado: EstadoEditor, accion: AccionEditor): EstadoEditor {
  switch (accion.tipo) {
    case "cargar":
      return { ...estadoInicial, formulario: accion.formulario, cargado: true };
    case "cambiar": {
      if (!estado.formulario) return estado;
      const r = accion.cambio(estado.formulario);
      const { formulario, aviso } = "formulario" in r ? r : { formulario: r, aviso: undefined };
      const avisoId = aviso ? estado.avisoId + 1 : estado.avisoId;
      // Sin cambio (p. ej. un movimiento no permitido): el aviso no tiene nada
      // que deshacer.
      if (formulario === estado.formulario)
        return { ...estado, aviso, avisoId, avisoDeshacible: false, ultimoCambio: undefined };
      return {
        ...estado,
        formulario,
        aviso,
        avisoId,
        avisoDeshacible: Boolean(aviso),
        version: estado.version + 1,
        pasado: [...estado.pasado, estado.formulario].slice(-MAX_DESHACER),
        futuro: [],
        ultimoCambio: accion.descripcion,
      };
    }
    case "deshacer": {
      const anterior = estado.pasado.at(-1);
      if (!anterior || !estado.formulario) return estado;
      return {
        ...estado,
        formulario: restaurar(anterior),
        pasado: estado.pasado.slice(0, -1),
        futuro: [...estado.futuro, estado.formulario],
        version: estado.version + 1,
        aviso: undefined,
        ultimoCambio: undefined,
      };
    }
    case "rehacer": {
      const siguiente = estado.futuro.at(-1);
      if (!siguiente || !estado.formulario) return estado;
      return {
        ...estado,
        formulario: restaurar(siguiente),
        pasado: [...estado.pasado, estado.formulario].slice(-MAX_DESHACER),
        futuro: estado.futuro.slice(0, -1),
        version: estado.version + 1,
        aviso: undefined,
        ultimoCambio: undefined,
      };
    }
    case "guardado":
      return {
        ...estado,
        versionGuardada: Math.max(estado.versionGuardada, accion.version),
        errorGuardado: false,
      };
    case "error_guardado":
      return { ...estado, errorGuardado: true };
    case "cerrar_aviso":
      return { ...estado, aviso: undefined, avisoDeshacible: undefined };
  }
}
