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
  /** Sube con cada aviso nuevo (aunque repita el texto), para llevarle el foco. */
  avisoId: number;
}

export type AccionEditor =
  | { tipo: "cargar"; formulario: Formulario | null }
  | { tipo: "cambiar"; cambio: (f: Formulario) => Formulario | Resultado }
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
};

export function reducirEditor(estado: EstadoEditor, accion: AccionEditor): EstadoEditor {
  switch (accion.tipo) {
    case "cargar":
      return { ...estadoInicial, formulario: accion.formulario, cargado: true };
    case "cambiar": {
      if (!estado.formulario) return estado;
      const r = accion.cambio(estado.formulario);
      const { formulario, aviso } = "formulario" in r ? r : { formulario: r, aviso: undefined };
      const avisoId = aviso ? estado.avisoId + 1 : estado.avisoId;
      if (formulario === estado.formulario) return { ...estado, aviso, avisoId };
      return { ...estado, formulario, aviso, avisoId, version: estado.version + 1 };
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
      return { ...estado, aviso: undefined };
  }
}
