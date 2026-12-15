import { generarId as idNuevo } from "@/lib/id";
import type { Formulario, Pregunta, TipoPersona } from "./schema";

/**
 * Plantillas base. Son solo el punto de partida: el usuario puede agregar,
 * renombrar o eliminar secciones y preguntas en el editor.
 *
 * Las preguntas se escriben con una `clave` local para poder declarar
 * condiciones ("mostrar si pep = Sí") antes de que existan los ids reales,
 * que se generan nuevos en cada formulario creado.
 */

interface PreguntaPlantilla extends Omit<Pregunta, "id" | "condicion"> {
  clave?: string;
  siResponde?: { clave: string; valor: string };
}

interface SeccionPlantilla {
  titulo: string;
  preguntas: PreguntaPlantilla[];
}

export interface OpcionesCreacion {
  generarId?: () => string;
  ahora?: Date;
  /** Nombre que eligió el usuario; si viene vacío se usa el de siempre. */
  titulo?: string;
}

type Extra = Partial<PreguntaPlantilla>;

const texto = (t: string, extra: Extra = {}): PreguntaPlantilla => ({
  texto: t,
  tipo: "texto_corto",
  obligatoria: true,
  ...extra,
});
const parrafo = (t: string, extra: Extra = {}) => texto(t, { tipo: "parrafo", ...extra });
const fecha = (t: string, extra: Extra = {}) => texto(t, { tipo: "fecha", ...extra });
const siNo = (t: string, extra: Extra = {}) => texto(t, { tipo: "si_no", ...extra });
const moneda = (t: string, extra: Extra = {}) => texto(t, { formato: "moneda", ...extra });
const lista = (t: string, opciones: string[], extra: Extra = {}) =>
  texto(t, { tipo: "lista_opciones", opciones, ...extra });
const listaPreparada = (
  t: string,
  listaPredefinida: NonNullable<Pregunta["listaPredefinida"]>,
  extra: Extra = {},
) => texto(t, { tipo: "lista_opciones", listaPredefinida, ...extra });

const siEsPep = { clave: "pep", valor: "Sí" };
const siEsRelacionado = { clave: "pep_relacionado", valor: "Sí" };

const declaracionYFirma = (sujeto: string): SeccionPlantilla => ({
  titulo: "Declaración jurada y firma",
  preguntas: [
    siNo(
      `Declaro bajo la gravedad de juramento que la información de ${sujeto} es ` +
        "verdadera y completa, y que los fondos no provienen de actividades " +
        "ilícitas. ¿Acepta esta declaración?",
    ),
    texto("Lugar de firma"),
    fecha("Fecha de firma"),
    texto("Nombre completo de quien firma"),
  ],
});

const SECCIONES_NATURAL: SeccionPlantilla[] = [
  {
    titulo: "Datos personales",
    preguntas: [
      texto("Nombre completo"),
      listaPreparada("Tipo de documento de identidad", "tipo_identificacion", {
        permiteOtra: true,
      }),
      texto("Número de documento de identidad"),
      fecha("Fecha de nacimiento"),
      listaPreparada("Nacionalidad", "pais"),
      listaPreparada("País de residencia", "pais"),
      parrafo("Dirección de residencia"),
      texto("Teléfono"),
      texto("Correo electrónico"),
    ],
  },
  {
    titulo: "Actividad económica",
    preguntas: [
      lista(
        "Situación laboral",
        [
          "Empleado",
          "Independiente",
          "Empresario",
          "Jubilado o pensionado",
          "Estudiante",
          "Sin actividad laboral",
        ],
        { permiteOtra: true },
      ),
      texto("Profesión u ocupación"),
      texto("Nombre del empleador o del negocio", { obligatoria: false }),
      texto("Cargo que ocupa", { obligatoria: false }),
      parrafo("Descripción de la actividad del negocio", { obligatoria: false }),
    ],
  },
  {
    titulo: "Perfil financiero",
    preguntas: [
      moneda("Ingreso mensual aproximado"),
      moneda("Otros ingresos mensuales", { obligatoria: false }),
      moneda("Patrimonio total aproximado"),
      listaPreparada("Origen principal de los fondos que invertirá", "origen_fondos", {
        permiteOtra: true,
      }),
      moneda("Monto estimado de la inversión inicial"),
    ],
  },
  {
    // Ley 23 de 2015: art. 4 (num. 3, 13 y 18) y art. 34 (plazo de 2 años).
    titulo: "Persona expuesta políticamente (PEP)",
    preguntas: [
      siNo(
        "¿Es usted, o ha sido en los últimos dos años, una persona expuesta políticamente (PEP)?",
        { clave: "pep" },
      ),
      texto("Cargo público que ocupa u ocupó", { siResponde: siEsPep }),
      texto("Institución", { siResponde: siEsPep }),
      fecha("Fecha de inicio del cargo", { siResponde: siEsPep }),
      fecha("Fecha de fin del cargo", { obligatoria: false, siResponde: siEsPep }),
      siNo("¿Es familiar cercano o estrecho colaborador de una PEP?", {
        clave: "pep_relacionado",
      }),
      texto("Nombre de la PEP con la que tiene relación", {
        siResponde: siEsRelacionado,
      }),
      lista(
        "Tipo de relación",
        ["Cónyuge", "Padre o madre", "Hijo o hija", "Hermano o hermana", "Estrecho colaborador"],
        { siResponde: siEsRelacionado },
      ),
    ],
  },
  {
    // Art. 17, Texto Único del Acuerdo 05-2014 de la SMV (mod. 2018).
    titulo: "Perfil del inversionista",
    preguntas: [
      lista(
        "Fuente principal de sus ingresos",
        ["Empleo", "Negocio propio", "Inversiones", "Pensión o jubilación"],
        { permiteOtra: true },
      ),
      lista("Experiencia invirtiendo", [
        "Ninguna",
        "Básica: cuentas de ahorro o depósitos a plazo",
        "Intermedia: fondos de inversión o bonos",
        "Amplia: acciones, derivados u otros instrumentos",
      ]),
      lista("Tolerancia al riesgo", [
        "Conservador: prefiero no arriesgar el capital",
        "Moderado: acepto pérdidas pequeñas por más rendimiento",
        "Agresivo: acepto pérdidas importantes buscando alto rendimiento",
      ]),
      lista(
        "Objetivo principal de la inversión",
        [
          "Preservar el capital",
          "Generar ingresos periódicos",
          "Hacer crecer el capital",
          "Especulación",
        ],
        { permiteOtra: true },
      ),
      lista("Plazo previsto de la inversión", [
        "Menos de 1 año",
        "De 1 a 3 años",
        "De 3 a 5 años",
        "Más de 5 años",
      ]),
      texto("Porcentaje de su patrimonio que destinará a esta inversión", {
        formato: "porcentaje",
      }),
      siNo(
        "¿Podría afrontar la pérdida de parte de esta inversión sin afectar sus gastos habituales?",
      ),
    ],
  },
  declaracionYFirma("este formulario"),
];

const SECCIONES_JURIDICA: SeccionPlantilla[] = [
  {
    titulo: "Datos de la empresa",
    preguntas: [
      texto("Razón social"),
      texto("Registro Único de Contribuyente (RUC)"),
      listaPreparada("País de constitución", "pais"),
      fecha("Fecha de constitución"),
      parrafo("Dirección de la empresa"),
      texto("Teléfono"),
      texto("Correo electrónico"),
    ],
  },
  {
    titulo: "Actividad económica",
    preguntas: [
      parrafo("Actividad principal de la empresa"),
      moneda("Ingresos anuales aproximados"),
      listaPreparada("Origen principal de los fondos que invertirá", "origen_fondos", {
        permiteOtra: true,
      }),
    ],
  },
  {
    titulo: "Representante legal",
    preguntas: [
      texto("Nombre completo del representante legal"),
      listaPreparada("Tipo de documento de identidad", "tipo_identificacion", {
        permiteOtra: true,
      }),
      texto("Número de documento de identidad"),
      listaPreparada("Nacionalidad", "pais"),
      siNo(
        "¿El representante legal es, o ha sido en los últimos dos años, una persona expuesta políticamente (PEP)?",
      ),
    ],
  },
  declaracionYFirma("la empresa"),
];

function armar(
  tituloBase: string,
  tipoPersona: TipoPersona,
  secciones: SeccionPlantilla[],
  { generarId = idNuevo, ahora = new Date(), titulo }: OpcionesCreacion,
): Formulario {
  const idsPorClave = new Map<string, string>();
  const fechaIso = ahora.toISOString();

  return {
    id: generarId(),
    titulo: titulo?.trim() || tituloBase,
    tipoPersona,
    creadoEn: fechaIso,
    actualizadoEn: fechaIso,
    secciones: secciones.map((s) => ({
      id: generarId(),
      titulo: s.titulo,
      preguntas: s.preguntas.map(({ clave, siResponde, ...resto }) => {
        const id = generarId();
        if (clave) idsPorClave.set(clave, id);
        const pregunta: Pregunta = { id, ...resto };
        if (siResponde) {
          const origen = idsPorClave.get(siResponde.clave);
          if (!origen) throw new Error(`Plantilla: clave "${siResponde.clave}" no definida antes.`);
          pregunta.condicion = { preguntaId: origen, valorEsperado: siResponde.valor };
        }
        return pregunta;
      }),
    })),
  };
}

export function crearFormularioNatural(opciones: OpcionesCreacion = {}): Formulario {
  return armar("KYC persona natural", "natural", SECCIONES_NATURAL, opciones);
}

export function crearFormularioJuridica(opciones: OpcionesCreacion = {}): Formulario {
  return armar("KYC persona jurídica", "juridica", SECCIONES_JURIDICA, opciones);
}

/** Formulario sin secciones ni preguntas, para armarlo desde cero. */
export function crearFormularioVacio(
  tipoPersona: TipoPersona,
  opciones: OpcionesCreacion = {},
): Formulario {
  return armar("Formulario sin nombre", tipoPersona, [], opciones);
}

export function crearFormulario(
  tipoPersona: TipoPersona,
  opciones: OpcionesCreacion = {},
): Formulario {
  return tipoPersona === "natural"
    ? crearFormularioNatural(opciones)
    : crearFormularioJuridica(opciones);
}
