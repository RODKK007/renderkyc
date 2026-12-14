import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { OPCION_OTRA, opcionesDePregunta } from "@/lib/listas-precargadas";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, Pregunta } from "@/lib/template/schema";

/**
 * Exportación a PDF rellenable (AcroForm): un campo por pregunta, que se
 * completa en cualquier lector de PDF. Lee la misma estructura que el
 * editor, la vista previa y el HTML; las listas preparadas se resuelven aquí.
 *
 * Las preguntas condicionales no se ocultan (la mayoría de los lectores no
 * ejecutan scripts): se muestran con una nota que dice cuándo responderlas y
 * no se marcan como obligatorias.
 */

// Carta (formato habitual en Panamá), en puntos.
const ANCHO = 612;
const ALTO = 792;
const MARGEN = 54;
const ANCHO_UTIL = ANCHO - 2 * MARGEN;
const PIE = 36; // espacio reservado para el número de página

const COLOR = {
  texto: rgb(0x16 / 255, 0x18 / 255, 0x1c / 255),
  suave: rgb(0x6b / 255, 0x72 / 255, 0x80 / 255),
  borde: rgb(0x8a / 255, 0x8f / 255, 0x98 / 255),
  separador: rgb(0xe5 / 255, 0xe7 / 255, 0xeb / 255),
  fondoCampo: rgb(1, 1, 1),
};

const TAM = { titulo: 18, seccion: 13, etiqueta: 10.5, texto: 10, nota: 9 };
const ALTO_CAMPO = 20;
const ALTO_PARRAFO = 64;
const RADIO = 11;
// Hasta cuántas opciones se muestran como casillas; más, como lista desplegable.
const MAX_CASILLAS = 8;

// Sustitutos legibles para símbolos frecuentes que la fuente estándar no tiene.
const SUSTITUTOS: Record<string, string> = {
  "≥": ">=",
  "≤": "<=",
  "≠": "!=",
  "✓": "",
  "✗": "",
  "→": "->",
};

interface Fuentes {
  normal: PDFFont;
  negrita: PDFFont;
  cursiva: PDFFont;
}

/**
 * Las fuentes estándar del PDF solo cubren el alfabeto latino (incluye
 * tildes, ñ, ¿, ¡, «, »). Cualquier otro carácter (emojis, otros alfabetos)
 * se reemplaza para que la descarga no falle.
 */
function crearLimpiador(fuente: PDFFont) {
  const cache = new Map<string, string>();
  return (texto: string): string =>
    Array.from(texto)
      .map((c) => {
        const guardado = cache.get(c);
        if (guardado !== undefined) return guardado;
        let resultado: string;
        if (c in SUSTITUTOS) resultado = SUSTITUTOS[c];
        else {
          try {
            fuente.encodeText(c);
            resultado = c;
          } catch {
            resultado = "?";
          }
        }
        cache.set(c, resultado);
        return resultado;
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
}

/** Parte un texto en líneas que caben en `ancho`. */
function partir(
  texto: string,
  fuente: PDFFont,
  tam: number,
  ancho: number,
): string[] {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(" ")) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (fuente.widthOfTextAtSize(prueba, tam) <= ancho || !actual) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas.length ? lineas : [""];
}

/** Nombre de campo válido en un PDF (el punto separa jerarquías). */
const nombreCampo = (id: string) => id.replace(/\./g, "_");

export async function generarPdf(f: Formulario): Promise<Uint8Array<ArrayBuffer>> {
  const doc = await PDFDocument.create();
  doc.setTitle(f.titulo, { showInWindowTitleBar: true });
  doc.setLanguage("es-PA");
  doc.setCreator("RenderKYC");
  doc.setProducer("RenderKYC");
  doc.setSubject("Formulario de debida diligencia");

  const fuentes: Fuentes = {
    normal: await doc.embedFont(StandardFonts.Helvetica),
    negrita: await doc.embedFont(StandardFonts.HelveticaBold),
    cursiva: await doc.embedFont(StandardFonts.HelveticaOblique),
  };
  const limpiar = crearLimpiador(fuentes.normal);
  const form = doc.getForm();
  const textos = new Map(
    f.secciones.flatMap((s) => s.preguntas).map((p) => [p.id, p.texto]),
  );

  let pagina: PDFPage = doc.addPage([ANCHO, ALTO]);
  let y = ALTO - MARGEN;

  const nuevaPagina = () => {
    pagina = doc.addPage([ANCHO, ALTO]);
    y = ALTO - MARGEN;
  };
  /** Pasa de página si lo que sigue (de alto `alto`) no cabe. */
  const asegurar = (alto: number) => {
    if (y - alto < MARGEN + PIE) nuevaPagina();
  };

  const escribir = (
    lineas: string[],
    fuente: PDFFont,
    tam: number,
    color = COLOR.texto,
    x = MARGEN,
  ) => {
    for (const linea of lineas) {
      y -= tam * 1.3;
      pagina.drawText(linea, { x, y, size: tam, font: fuente, color });
    }
  };

  const estiloCampo = {
    borderColor: COLOR.borde,
    borderWidth: 1,
    backgroundColor: COLOR.fondoCampo,
    textColor: COLOR.texto,
  };

  // Encabezado.
  escribir(
    partir(limpiar(f.titulo), fuentes.negrita, TAM.titulo, ANCHO_UTIL),
    fuentes.negrita,
    TAM.titulo,
  );
  y -= 4;
  escribir(
    [
      limpiar(
        `${ETIQUETAS_PERSONA[f.tipoPersona]} · Formulario de debida diligencia`,
      ),
    ],
    fuentes.normal,
    TAM.texto,
    COLOR.suave,
  );
  escribir(
    partir(
      "Complete los campos en su lector de PDF. Los campos marcados con * son obligatorios.",
      fuentes.normal,
      TAM.nota,
      ANCHO_UTIL,
    ),
    fuentes.normal,
    TAM.nota,
    COLOR.suave,
  );
  y -= 12;

  f.secciones.forEach((seccion, i) => {
    const titulo = partir(
      limpiar(`${i + 1}. ${seccion.titulo}`),
      fuentes.negrita,
      TAM.seccion,
      ANCHO_UTIL,
    );
    // El título no queda solo al final de una página: se exige espacio para
    // el título y al menos una pregunta corta.
    asegurar(titulo.length * TAM.seccion * 1.3 + 14 + 60);
    y -= 10;
    escribir(titulo, fuentes.negrita, TAM.seccion);
    y -= 6;
    pagina.drawLine({
      start: { x: MARGEN, y },
      end: { x: ANCHO - MARGEN, y },
      thickness: 1,
      color: COLOR.separador,
    });
    y -= 10;
    if (seccion.preguntas.length === 0) {
      escribir(
        ["Esta sección no tiene preguntas."],
        fuentes.cursiva,
        TAM.nota,
        COLOR.suave,
      );
      y -= 8;
    }
    for (const p of seccion.preguntas) dibujarPregunta(p);
    y -= 6;
  });

  function dibujarPregunta(p: Pregunta) {
    const etiqueta = partir(
      `${limpiar(p.texto)}${p.obligatoria && !p.condicion ? " *" : ""}`,
      fuentes.negrita,
      TAM.etiqueta,
      ANCHO_UTIL,
    );
    const nota = p.condicion
      ? partir(
          limpiar(
            `Responda solo si la respuesta a «${textos.get(p.condicion.preguntaId) ?? "otra pregunta"}» ` +
              `es «${p.condicion.valorEsperado}».`,
          ),
          fuentes.cursiva,
          TAM.nota,
          ANCHO_UTIL,
        )
      : [];
    const opciones = opcionesDePregunta(p).map(limpiar);
    const conOtra = p.tipo === "lista_opciones" && p.permiteOtra;
    const todas = conOtra ? [...opciones, OPCION_OTRA] : opciones;
    const casillas =
      p.tipo === "si_no" ||
      (p.tipo === "lista_opciones" && todas.length <= MAX_CASILLAS);
    const filasCasillas = casillas ? Math.ceil(todas.length / 2) : 0;

    const altoControl =
      p.tipo === "parrafo"
        ? ALTO_PARRAFO
        : casillas
          ? p.tipo === "si_no"
            ? 18
            : filasCasillas * 18
          : ALTO_CAMPO;
    const altoOtra = conOtra ? TAM.texto * 1.3 + 4 + ALTO_CAMPO + 4 : 0;
    const alto =
      etiqueta.length * TAM.etiqueta * 1.3 +
      nota.length * TAM.nota * 1.3 +
      6 +
      altoControl +
      altoOtra +
      14;
    asegurar(alto);

    escribir(etiqueta, fuentes.negrita, TAM.etiqueta);
    if (nota.length) escribir(nota, fuentes.cursiva, TAM.nota, COLOR.suave);
    y -= 6;

    const nombre = nombreCampo(p.id);
    const exigir = p.obligatoria && !p.condicion;

    if (casillas) {
      const grupo = form.createRadioGroup(nombre);
      if (p.tipo === "si_no") {
        // Sí y No en una sola fila.
        let x = MARGEN;
        for (const o of todas) {
          grupo.addOptionToPage(o, pagina, {
            x,
            y: y - RADIO - 2,
            width: RADIO,
            height: RADIO,
            borderColor: COLOR.borde,
            borderWidth: 1,
          });
          pagina.drawText(o, {
            x: x + RADIO + 6,
            y: y - RADIO,
            size: TAM.texto,
            font: fuentes.normal,
            color: COLOR.texto,
          });
          x += RADIO + 6 + fuentes.normal.widthOfTextAtSize(o, TAM.texto) + 24;
        }
        y -= 18;
      } else {
        // Opciones en dos columnas.
        const anchoColumna = ANCHO_UTIL / 2;
        todas.forEach((o, i) => {
          const x = MARGEN + (i % 2) * anchoColumna;
          const fila = Math.floor(i / 2);
          const yFila = y - fila * 18;
          grupo.addOptionToPage(o, pagina, {
            x,
            y: yFila - RADIO - 2,
            width: RADIO,
            height: RADIO,
            borderColor: COLOR.borde,
            borderWidth: 1,
          });
          const texto = partir(
            o,
            fuentes.normal,
            TAM.texto,
            anchoColumna - RADIO - 14,
          )[0];
          pagina.drawText(texto, {
            x: x + RADIO + 6,
            y: yFila - RADIO,
            size: TAM.texto,
            font: fuentes.normal,
            color: COLOR.texto,
          });
        });
        y -= filasCasillas * 18;
      }
      if (exigir) grupo.enableRequired();
    } else if (p.tipo === "lista_opciones") {
      const lista = form.createDropdown(nombre);
      lista.addOptions(todas);
      lista.addToPage(pagina, {
        x: MARGEN,
        y: y - ALTO_CAMPO,
        width: ANCHO_UTIL,
        height: ALTO_CAMPO,
        font: fuentes.normal,
        ...estiloCampo,
      });
      lista.setFontSize(TAM.texto);
      if (exigir) lista.enableRequired();
      y -= ALTO_CAMPO;
    } else {
      const campo = form.createTextField(nombre);
      let x = MARGEN;
      let ancho = ANCHO_UTIL;
      if (p.tipo === "parrafo") campo.enableMultiline();
      if (p.tipo === "fecha" || p.formato) ancho = 180;
      if (p.formato === "moneda") {
        pagina.drawText("B/.", {
          x,
          y: y - 14,
          size: TAM.texto,
          font: fuentes.negrita,
          color: COLOR.suave,
        });
        x += 22;
      }
      const alto = p.tipo === "parrafo" ? ALTO_PARRAFO : ALTO_CAMPO;
      campo.addToPage(pagina, {
        x,
        y: y - alto,
        width: ancho,
        height: alto,
        font: fuentes.normal,
        ...estiloCampo,
      });
      campo.setFontSize(TAM.texto);
      if (p.formato === "porcentaje") {
        pagina.drawText("%", {
          x: x + ancho + 6,
          y: y - 14,
          size: TAM.texto,
          font: fuentes.negrita,
          color: COLOR.suave,
        });
      }
      if (p.tipo === "fecha") {
        pagina.drawText("dd/mm/aaaa", {
          x: x + ancho + 8,
          y: y - 14,
          size: TAM.nota,
          font: fuentes.normal,
          color: COLOR.suave,
        });
      }
      if (exigir) campo.enableRequired();
      y -= alto;
    }

    if (conOtra) {
      y -= 4;
      escribir(
        [`Si eligió «${OPCION_OTRA}», especifique:`],
        fuentes.normal,
        TAM.texto,
      );
      y -= 4;
      const otra = form.createTextField(`${nombre}-otra`);
      otra.addToPage(pagina, {
        x: MARGEN,
        y: y - ALTO_CAMPO,
        width: ANCHO_UTIL,
        height: ALTO_CAMPO,
        font: fuentes.normal,
        ...estiloCampo,
      });
      otra.setFontSize(TAM.texto);
      y -= ALTO_CAMPO;
    }
    y -= 14;
  }

  // Pie de página: título y número, en todas las páginas.
  const paginas = doc.getPages();
  const tituloPie = partir(
    limpiar(f.titulo),
    fuentes.normal,
    TAM.nota,
    ANCHO_UTIL - 90,
  )[0];
  paginas.forEach((pag, i) => {
    pag.drawText(tituloPie, {
      x: MARGEN,
      y: MARGEN - 20,
      size: TAM.nota,
      font: fuentes.normal,
      color: COLOR.suave,
    });
    const numero = `Página ${i + 1} de ${paginas.length}`;
    pag.drawText(numero, {
      x: ANCHO - MARGEN - fuentes.normal.widthOfTextAtSize(numero, TAM.nota),
      y: MARGEN - 20,
      size: TAM.nota,
      font: fuentes.normal,
      color: COLOR.suave,
    });
  });

  form.updateFieldAppearances(fuentes.normal);
  // Copia con ArrayBuffer propio (lo que acepta Blob en TypeScript).
  return new Uint8Array(await doc.save());
}
