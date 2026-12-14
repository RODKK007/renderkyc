/**
 * Da a un cuadro de párrafo el alto de su texto, para que se lea todo lo
 * escrito sin barra de desplazamiento interna (también al imprimir).
 * Primero se pone en "auto" para que también se achique si el texto se acorta.
 */
export function ajustarAlto(area: HTMLTextAreaElement) {
  // Donde el navegador ya lo hace solo (field-sizing: content), no se fija un
  // alto: así también se reajusta al cambiar el ancho del panel.
  if (typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content")) return;
  area.style.height = "auto";
  // Con box-sizing: border-box el alto incluye los bordes.
  const bordes = Math.max(0, area.offsetHeight - area.clientHeight);
  area.style.height = `${area.scrollHeight + bordes}px`;
}
