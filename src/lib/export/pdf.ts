import {
  PDFDocument,
  PDFHexString,
  PDFName,
  StandardFonts,
  rgb,
  type PDFField,
  type PDFTextField,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { OPCION_OTRA, opcionesDePregunta } from "@/lib/listas-precargadas";
import { formularioParaEntregar } from "@/lib/template/condiciones";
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
// 12 cubre las listas preparadas medianas (origen de fondos) para que en
// papel se vean sus opciones; los países van en lista desplegable.
const MAX_CASILLAS = 12;
const INTERLINEA_OPCION = 12;
// Lista larga de varias respuestas (países): recuadro con varias filas.
const ALTO_LISTA_MULTIPLE = 90;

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

/** Parte un texto en líneas que caben en `ancho` (corta por letras una palabra demasiado larga). */
export function partir(
  texto: string,
  fuente: PDFFont,
  tam: number,
  ancho: number,
): string[] {
  const lineas: string[] = [];
  let actual = "";
  const cabe = (t: string) => fuente.widthOfTextAtSize(t, tam) <= ancho;
  for (const palabra of texto.split(" ")) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (cabe(prueba)) {
      actual = prueba;
      continue;
    }
    if (actual) lineas.push(actual);
    actual = palabra;
    // Una palabra que no cabe sola (una dirección web, un número largo).
    while (!cabe(actual)) {
      let corte = 1;
      while (corte < actual.length && cabe(actual.slice(0, corte + 1))) corte++;
      lineas.push(actual.slice(0, corte));
      actual = actual.slice(corte);
    }
  }
  if (actual) lineas.push(actual);
  return lineas.length ? lineas : [""];
}

/**
 * Opciones distintas y no vacías: al limpiar caracteres dos opciones pueden
 * quedar iguales (o vacías) y en un grupo de casillas se marcarían juntas.
 */
function unicas(opciones: string[]): string[] {
  const vistas = new Set<string>();
  return opciones.map((o, i) => {
    let valor = o || `Opción ${i + 1}`;
    for (let n = 2; vistas.has(valor); n++)
      valor = `${o || `Opción ${i + 1}`} (${n})`;
    vistas.add(valor);
    return valor;
  });
}

/** Descripción del campo (TU): es lo que leen los lectores de pantalla. */
function describir(campo: PDFField, texto: string) {
  campo.acroField.dict.set(PDFName.of("TU"), PDFHexString.fromText(texto));
}

/** Nombre de campo válido en un PDF (el punto separa jerarquías). */
const nombreCampo = (id: string) => id.replace(/\./g, "_");

export async function generarPdf(
  formulario: Formulario,
): Promise<Uint8Array<ArrayBuffer>> {
  const f = formularioParaEntregar(formulario);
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
  const parrafos: PDFTextField[] = [];
  const textos = new Map(
    f.secciones.flatMap((s) => s.preguntas).map((p) => [p.id, p.texto]),
  );

  let pagina: PDFPage = doc.addPage([ANCHO, ALTO]);
  let y = ALTO - MARGEN;

  const nuevaPagina = () => {
    pagina = doc.addPage([ANCHO, ALTO]);
    y = ALTO - MARGEN;
  };
  /**
   * Pasa de página si lo que sigue (de alto `alto`) no cabe. Algo más alto
   * que una página entera empieza arriba y se reparte (ver `escribir`).
   */
  const asegurar = (alto: number) => {
    const maximo = ALTO - 2 * MARGEN - PIE;
    if (y - Math.min(alto, maximo) < MARGEN + PIE) nuevaPagina();
  };

  const escribir = (
    lineas: string[],
    fuente: PDFFont,
    tam: number,
    color = COLOR.texto,
    x = MARGEN,
  ) => {
    for (const linea of lineas) {
      // Un texto muy largo continúa en la página siguiente, sin pisar el pie.
      if (y - tam * 1.3 < MARGEN + PIE) nuevaPagina();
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
    const multiple = p.tipo === "lista_opciones" && Boolean(p.seleccionMultiple);
    const notaCondicion = p.condicion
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
    const nota = multiple
      ? [...notaCondicion, "Puede marcar varias opciones."]
      : notaCondicion;
    const conOtra = p.tipo === "lista_opciones" && p.permiteOtra;
    const todas = unicas([
      ...opcionesDePregunta(p).map(limpiar),
      ...(conOtra ? [OPCION_OTRA] : []),
    ]);
    const casillas =
      p.tipo === "si_no" ||
      (p.tipo === "lista_opciones" && todas.length <= MAX_CASILLAS);
    // Opciones en dos columnas, cada una con todas sus líneas.
    const anchoColumna = ANCHO_UTIL / 2;
    const lineasOpcion = todas.map((o) =>
      partir(o, fuentes.normal, TAM.texto, anchoColumna - RADIO - 14),
    );
    const altosFila: number[] = [];
    if (casillas && p.tipo !== "si_no") {
      for (let i = 0; i < todas.length; i += 2) {
        const lineas = Math.max(
          lineasOpcion[i].length,
          lineasOpcion[i + 1]?.length ?? 1,
        );
        altosFila.push(Math.max(18, (lineas - 1) * INTERLINEA_OPCION + 18));
      }
    }

    const altoControl =
      p.tipo === "parrafo"
        ? ALTO_PARRAFO
        : casillas
          ? p.tipo === "si_no"
            ? 18
            : altosFila.reduce((a, b) => a + b, 0)
          : multiple
            ? ALTO_LISTA_MULTIPLE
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
    // Si la etiqueta era muy larga, el campo puede no caber ya en esta página.
    asegurar(altoControl + altoOtra);

    const nombre = nombreCampo(p.id);
    const exigir = p.obligatoria && !p.condicion;

    if (casillas && multiple) {
      // Varias respuestas: una casilla cuadrada por opción.
      todas.forEach((o, i) => {
        const x = MARGEN + (i % 2) * anchoColumna;
        const fila = Math.floor(i / 2);
        const yFila = y - altosFila.slice(0, fila).reduce((a, b) => a + b, 0);
        const casilla = form.createCheckBox(`${nombre}-${i + 1}`);
        describir(casilla, `${p.texto}: ${o}`);
        casilla.addToPage(pagina, {
          x,
          y: yFila - RADIO - 2,
          width: RADIO,
          height: RADIO,
          borderColor: COLOR.borde,
          borderWidth: 1,
        });
        lineasOpcion[i].forEach((linea, n) =>
          pagina.drawText(linea, {
            x: x + RADIO + 6,
            y: yFila - RADIO - n * INTERLINEA_OPCION,
            size: TAM.texto,
            font: fuentes.normal,
            color: COLOR.texto,
          }),
        );
      });
      y -= altosFila.reduce((a, b) => a + b, 0);
    } else if (casillas) {
      const grupo = form.createRadioGroup(nombre);
      describir(grupo, p.texto);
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
        todas.forEach((o, i) => {
          const x = MARGEN + (i % 2) * anchoColumna;
          const fila = Math.floor(i / 2);
          const yFila = y - altosFila.slice(0, fila).reduce((a, b) => a + b, 0);
          grupo.addOptionToPage(o, pagina, {
            x,
            y: yFila - RADIO - 2,
            width: RADIO,
            height: RADIO,
            borderColor: COLOR.borde,
            borderWidth: 1,
          });
          lineasOpcion[i].forEach((linea, n) =>
            pagina.drawText(linea, {
              x: x + RADIO + 6,
              y: yFila - RADIO - n * INTERLINEA_OPCION,
              size: TAM.texto,
              font: fuentes.normal,
              color: COLOR.texto,
            }),
          );
        });
        y -= altosFila.reduce((a, b) => a + b, 0);
      }
      if (exigir) grupo.enableRequired();
    } else if (multiple) {
      // Lista larga de varias respuestas: recuadro donde se marcan varias
      // (Ctrl + clic en la mayoría de los lectores).
      const lista = form.createOptionList(nombre);
      describir(lista, p.texto);
      lista.addOptions(todas);
      lista.enableMultiselect();
      lista.addToPage(pagina, {
        x: MARGEN,
        y: y - ALTO_LISTA_MULTIPLE,
        width: ANCHO_UTIL,
        height: ALTO_LISTA_MULTIPLE,
        font: fuentes.normal,
        ...estiloCampo,
      });
      lista.setFontSize(TAM.texto);
      if (exigir) lista.enableRequired();
      y -= ALTO_LISTA_MULTIPLE;
    } else if (p.tipo === "lista_opciones") {
      const lista = form.createDropdown(nombre);
      describir(lista, p.texto);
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
      describir(campo, p.texto);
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
      // Párrafo: tamaño automático, para que el lector achique la letra y
      // todo lo escrito quede a la vista (también al imprimir).
      campo.setFontSize(TAM.texto);
      if (p.tipo === "parrafo") parrafos.push(campo);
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
        [`Si ${multiple ? "marcó" : "eligió"} «${OPCION_OTRA}», especifique:`],
        fuentes.normal,
        TAM.texto,
      );
      y -= 4;
      const otra = form.createTextField(`${nombre}-otra`);
      describir(otra, `${p.texto}: especifique`);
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
  // Párrafos: tamaño de letra automático (0 Tf), para que el lector achique
  // la letra y todo lo escrito quede a la vista (también al imprimir). Se
  // fija después de generar las apariencias, que si no calculan un tamaño
  // fijo a partir del campo vacío.
  const automatico = (da: string | undefined) =>
    (da ?? "").replace(/(\/\S+) [\d.]+ Tf/, "$1 0 Tf");
  for (const campo of parrafos) {
    const da = automatico(campo.acroField.getDefaultAppearance());
    if (da) campo.acroField.setDefaultAppearance(da);
    for (const w of campo.acroField.getWidgets()) {
      const daW = automatico(w.getDefaultAppearance());
      if (daW) w.setDefaultAppearance(daW);
    }
  }
  // Copia con ArrayBuffer propio (lo que acepta Blob en TypeScript).
  return new Uint8Array(await doc.save());
}
