import { OPCION_OTRA, opcionesDePregunta } from "@/lib/listas-precargadas";
import { formularioParaEntregar } from "@/lib/template/condiciones";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, Pregunta } from "@/lib/template/schema";

/**
 * Exportación HTML: un solo archivo, sin dependencias, que se abre en
 * cualquier navegador. Permite llenar los campos (con las preguntas
 * condicionales funcionando) e imprimirlo. Lee la misma estructura que el
 * editor y la vista previa; las listas preparadas se resuelven aquí.
 */

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Todo texto del usuario pasa por aquí (contenido y atributos). */
export const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ESCAPES[c]);

const idCampo = (p: Pregunta) => `campo-${p.id}`;

const asterisco = (p: Pregunta) =>
  p.obligatoria ? ' <span class="obligatorio" aria-hidden="true">*</span>' : "";

const etiqueta = (p: Pregunta) =>
  `<label for="${escapar(idCampo(p))}">${escapar(p.texto)}${asterisco(p)}</label>`;

// data-obligatoria guarda si la pregunta se exige; el script quita
// `required` mientras la pregunta está oculta.
const exigir = (p: Pregunta) =>
  p.obligatoria ? ' required data-obligatoria="1"' : "";

// Hasta cuántas opciones se imprimen como casillas; más, como una línea.
const MAX_OPCIONES_IMPRESAS = 15;

// Sin JavaScript se ve siempre; el script lo oculta y, si la lista es
// obligatoria, lo exige solo cuando se elige «Otra».
function campoOtra(p: Pregunta, id: string): string {
  if (!p.permiteOtra) return "";
  return (
    `<div class="otra"><label for="${id}-otra">Especifique: ${escapar(p.texto)}</label>` +
    `<input type="text" id="${id}-otra" name="${escapar(p.id)}-otra"` +
    `${p.obligatoria ? ' data-obligatoria-otra="1"' : ""}></div>`
  );
}

function control(p: Pregunta, descrito?: string): string {
  const id = escapar(idCampo(p));
  const describe = descrito ? ` aria-describedby="${escapar(descrito)}"` : "";

  if (p.tipo === "si_no") {
    const opciones = opcionesDePregunta(p)
      .map(
        (o, i) =>
          `<label class="opcion"><input type="radio" name="${escapar(p.id)}" value="${escapar(o)}"` +
          `${i === 0 ? ` id="${id}"` : ""}${exigir(p)}> ${escapar(o)}</label>`,
      )
      .join("");
    return (
      `<fieldset${describe}><legend>${escapar(p.texto)}${asterisco(p)}</legend>` +
      `<div class="si-no">${opciones}</div></fieldset>`
    );
  }

  if (p.tipo === "lista_opciones" && p.seleccionMultiple) {
    // Varias respuestas: casillas cuadradas (también se imprimen así). Si es
    // obligatoria, el script exige marcar al menos una (no todas).
    const casillas = [
      ...opcionesDePregunta(p),
      ...(p.permiteOtra ? [OPCION_OTRA] : []),
    ]
      .map(
        (o, i) =>
          `<label class="opcion"><input type="checkbox" name="${escapar(p.id)}" value="${escapar(o)}"` +
          `${i === 0 ? ` id="${id}"` : ""}> ${escapar(o)}</label>`,
      )
      .join("");
    return (
      `<fieldset${describe}${p.obligatoria ? ' data-casillas-obligatorias="1"' : ""}>` +
      `<legend>${escapar(p.texto)}${asterisco(p)} <span class="ayuda">(puede marcar varias)</span></legend>` +
      `<div class="casillas">${casillas}</div></fieldset>${campoOtra(p, id)}`
    );
  }

  if (p.tipo === "lista_opciones") {
    const opciones = [
      ...opcionesDePregunta(p),
      ...(p.permiteOtra ? [OPCION_OTRA] : []),
    ]
      .map((o) => `<option value="${escapar(o)}">${escapar(o)}</option>`)
      .join("");
    // Sin JavaScript se ve siempre; el script lo oculta y, si la lista es
    // obligatoria, lo exige solo cuando se elige «Otra».
    const otra = campoOtra(p, id);
    // Para imprimir en blanco y llenar a mano: las opciones como casillas
    // (o una línea si son muchas, como los países).
    const todas = [
      ...opcionesDePregunta(p),
      ...(p.permiteOtra ? [OPCION_OTRA] : []),
    ];
    const impreso =
      todas.length > MAX_OPCIONES_IMPRESAS
        ? '<div class="impreso linea" aria-hidden="true"></div>'
        : `<ul class="impreso" aria-hidden="true">${todas.map((o) => `<li>${escapar(o)}</li>`).join("")}</ul>`;
    return (
      `${etiqueta(p)}<select id="${id}" name="${escapar(p.id)}"${exigir(p)}${describe}>` +
      `<option value="">Elige una opción</option>${opciones}</select>${impreso}${otra}`
    );
  }

  if (p.tipo === "parrafo") {
    return `${etiqueta(p)}<textarea id="${id}" name="${escapar(p.id)}" rows="3"${exigir(p)}${describe}></textarea>`;
  }

  if (p.tipo === "fecha") {
    return `${etiqueta(p)}<input type="date" id="${id}" name="${escapar(p.id)}" class="corto"${exigir(p)}${describe}>`;
  }

  // Texto corto, con su formato.
  const numerico = p.formato !== undefined;
  const antes = p.formato === "moneda" ? '<span class="unidad">B/.</span>' : "";
  const despues =
    p.formato === "porcentaje" ? '<span class="unidad">%</span>' : "";
  return (
    `${etiqueta(p)}<div class="con-unidad">${antes}` +
    `<input type="text" id="${id}" name="${escapar(p.id)}"${numerico ? ' inputmode="decimal" class="corto"' : ""}${exigir(p)}${describe}>` +
    `${despues}</div>`
  );
}

function pregunta(p: Pregunta, textos: Map<string, string>): string {
  if (!p.condicion) return `<div class="pregunta">${control(p)}</div>`;
  const { preguntaId, valorEsperado } = p.condicion;
  const nota =
    `Este campo aparece solo porque la respuesta a «${textos.get(preguntaId) ?? "otra pregunta"}» ` +
    `es «${valorEsperado}».`;
  // Sin `hidden` en el HTML: si el script no corre (visor sin JavaScript),
  // la pregunta se ve con su nota en vez de quedar inaccesible.
  const idNota = `${idCampo(p)}-nota`;
  return (
    `<div class="pregunta condicional" data-depende="${escapar(preguntaId)}" ` +
    `data-valor="${escapar(valorEsperado)}">${control(p, idNota)}` +
    `<p class="nota" id="${escapar(idNota)}">${escapar(nota)}</p></div>`
  );
}

// Muestra u oculta las preguntas condicionales según las respuestas, en el
// orden del formulario (así se ocultan en cadena), y el campo «Otra».
// No contiene datos del formulario: todo se lee de atributos ya escapados.
const SCRIPT = `
(function () {
  var OTRA = ${JSON.stringify(OPCION_OTRA)};
  function valor(id) {
    var radios = document.getElementsByName(id);
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].type === "radio" && radios[i].checked) return radios[i].value;
    }
    var campo = document.getElementById("campo-" + id);
    return campo && campo.type !== "radio" ? campo.value : "";
  }
  function actualizar() {
    var visibles = {};
    document.querySelectorAll(".pregunta").forEach(function (bloque) {
      var campo = bloque.querySelector("[id^='campo-']");
      var id = campo ? campo.id.slice(6) : "";
      var dep = bloque.getAttribute("data-depende");
      var ver = !dep || (visibles[dep] && valor(dep) === bloque.getAttribute("data-valor"));
      bloque.hidden = !ver;
      if (ver) visibles[id] = true;
      bloque.querySelectorAll("[data-obligatoria]").forEach(function (c) { c.required = ver; });
      bloque.querySelectorAll("[data-casillas-obligatorias]").forEach(function (grupo) {
        var cajas = grupo.querySelectorAll("input[type=checkbox]");
        var alguna = false;
        cajas.forEach(function (c) { if (c.checked) alguna = true; });
        cajas.forEach(function (c) { c.required = ver && !alguna; });
      });
    });
    document.querySelectorAll(".otra").forEach(function (otra) {
      var lista = otra.parentElement.querySelector("select");
      var elegida = !!lista && lista.value === OTRA;
      otra.parentElement.querySelectorAll("input[type=checkbox]").forEach(function (c) {
        if (c.value === OTRA && c.checked) elegida = true;
      });
      otra.hidden = !elegida;
      var detalle = otra.querySelector("[data-obligatoria-otra]");
      if (detalle) detalle.required = !otra.hidden;
    });
  }
  // Los párrafos crecen con el texto (donde no hay field-sizing).
  function ajustarAlto(area) {
    if (window.CSS && CSS.supports && CSS.supports("field-sizing", "content")) return;
    area.style.height = "auto";
    var bordes = Math.max(0, area.offsetHeight - area.clientHeight);
    area.style.height = area.scrollHeight + bordes + "px";
  }
  document.addEventListener("input", function (e) {
    if (e.target && e.target.tagName === "TEXTAREA") ajustarAlto(e.target);
  });
  document.addEventListener("change", actualizar);
  document.addEventListener("input", actualizar);
  var imprimir = document.getElementById("imprimir");
  if (imprimir) imprimir.addEventListener("click", function () { window.print(); });
  actualizar();
})();
`;

const ESTILOS = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
body { margin: 0; background: #fafafa; color: #16181c;
  font: 16px/1.5 Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
main { max-width: 760px; margin: 32px auto; background: #fff; border: 1px solid #d9d9d9;
  border-radius: 10px; padding: 48px; }
header { margin-bottom: 40px; }
h1 { font-size: 28px; margin: 0 0 4px; }
.sub, .nota, .ayuda { color: #6b7280; margin: 0; }
.ayuda, .nota { font-size: 14px; }
section { margin-bottom: 40px; }
h2 { font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; margin: 0 0 20px; }
.pregunta { margin-bottom: 20px; display: flex; flex-direction: column; gap: 8px; }
.pregunta[hidden], .otra[hidden] { display: none; }
.condicional { background: #fafafa; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; }
label, legend { font-weight: 600; }
fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.obligatorio { color: #b91c1c; }
input[type="text"], input[type="date"], select, textarea { width: 100%; min-height: 44px;
  font: inherit; color: inherit; background: #fff; border: 1px solid #8a8f98; border-radius: 8px;
  padding: 8px 14px; }
textarea { resize: none; overflow: hidden; field-sizing: content; min-height: 96px; max-width: 100%; }
.corto { max-width: 224px; }
.con-unidad { display: flex; align-items: center; gap: 8px; }
.unidad { color: #6b7280; font-weight: 600; }
.si-no { display: flex; gap: 24px; }
.opcion { font-weight: 400; display: flex; align-items: center; gap: 8px; min-height: 44px; }
.opcion input { width: 20px; height: 20px; }
.casillas { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0 16px; }
legend .ayuda { font-weight: 400; }
.otra { display: flex; flex-direction: column; gap: 8px; padding-left: 16px; }
.otra label { font-weight: 400; }
.impreso { display: none; }
:focus-visible { outline: 3px solid #16181c; outline-offset: 2px; }
.acciones { display: flex; justify-content: flex-end; margin-bottom: 24px; }
button { font: inherit; font-weight: 600; min-height: 44px; padding: 8px 20px; border-radius: 9px;
  border: 0; background: #16181c; color: #fff; cursor: pointer; }
@media (max-width: 640px) { main { margin: 0; border: 0; border-radius: 0; padding: 24px; } }
@media print {
  body { background: #fff; }
  main { margin: 0; border: 0; padding: 0; max-width: none; }
  .no-imprimir { display: none; }
  .condicional { break-inside: avoid; }
  /* Lista sin respuesta: en papel se imprimen las opciones (o una línea). */
  .pregunta:has(select option[value=""]:checked) select { display: none; }
  .pregunta:has(select option[value=""]:checked) .impreso { display: block; }
  ul.impreso { list-style: none; margin: 0; padding: 0; columns: 2; }
  ul.impreso li::before { content: "\\2610  "; }
  .impreso.linea { border-bottom: 1px solid #16181c; height: 28px; }
  section { break-inside: auto; }
}
`;

export function generarHtml(formulario: Formulario): string {
  const f = formularioParaEntregar(formulario);
  const textos = new Map(
    f.secciones.flatMap((s) => s.preguntas).map((p) => [p.id, p.texto]),
  );
  const secciones = f.secciones
    .map(
      (s, i) =>
        `<section><h2>${escapar(`${i + 1}. ${s.titulo}`)}</h2>` +
        (s.preguntas.length === 0
          ? '<p class="ayuda">Esta sección no tiene preguntas.</p>'
          : s.preguntas.map((p) => pregunta(p, textos)).join("\n")) +
        "</section>",
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(f.titulo)}</title>
<style>${ESTILOS}</style>
</head>
<body>
<main>
<div class="acciones no-imprimir"><button type="button" id="imprimir" class="no-imprimir">Imprimir</button></div>
<header>
<h1>${escapar(f.titulo)}</h1>
<p class="sub">${escapar(ETIQUETAS_PERSONA[f.tipoPersona])} · Formulario de debida diligencia</p>
<p class="ayuda">Los campos marcados con * son obligatorios.</p>
</header>
<form>
${secciones}
</form>
</main>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

/** Nombre de archivo simple a partir del título: "kyc-persona-natural.html". */
export function nombreArchivo(titulo: string, extension: string): string {
  const base = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "formulario"}.${extension}`;
}
