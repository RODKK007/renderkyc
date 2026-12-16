/**
 * Pasos del recorrido guiado de cada pantalla. Cada paso señala un elemento
 * marcado con `data-recorrido="<destino>"`; sin destino, el paso sale en el
 * centro. Si el elemento no está en la página (por ejemplo, no hay
 * formularios todavía), el paso se salta.
 */
export interface PasoRecorrido {
  destino?: string;
  titulo: string;
  texto: string;
}

export type NombreRecorrido = "formularios" | "editor";

export const PASOS_FORMULARIOS: PasoRecorrido[] = [
  {
    titulo: "Te damos la bienvenida a RenderKYC",
    texto:
      "En unos pocos pasos te mostramos cómo crear y preparar tus formularios KYC. Puedes saltar el recorrido cuando quieras.",
  },
  {
    destino: "crear",
    titulo: "Crea un formulario",
    texto:
      "Empieza con un formulario en blanco o con una plantilla base para persona natural o jurídica. Después puedes cambiar todas sus secciones y preguntas.",
  },
  {
    destino: "cargar",
    titulo: "Carga una copia guardada",
    texto:
      "Si descargaste antes una copia de la plantilla, o alguien te pasó una, ábrela aquí para seguir trabajando en ella.",
  },
  {
    destino: "tarjeta",
    titulo: "Tus formularios",
    texto:
      "Cada tarjeta es un formulario guardado en tu cuenta. Desde aquí lo editas, ves cómo queda, lo descargas o lo eliminas.",
  },
  {
    destino: "recorrido",
    titulo: "Vuelve a verlo cuando quieras",
    texto:
      "Este botón repite el recorrido. Dentro de cada formulario hay otro recorrido que explica cómo cambiar sus preguntas.",
  },
];

export const PASOS_EDITOR: PasoRecorrido[] = [
  {
    titulo: "Así funciona el editor",
    texto:
      "A la izquierda cambias las secciones y preguntas, y a la derecha ves cómo queda el formulario. Te mostramos cada parte.",
  },
  {
    destino: "nombre",
    titulo: "Nombre y guardado",
    texto:
      "Con el lápiz le cambias el nombre al formulario. No hace falta guardar: cada cambio se guarda solo y aquí ves si ya quedó guardado.",
  },
  {
    destino: "seccion",
    titulo: "Secciones",
    texto:
      "El formulario se divide en secciones. Con los botones de su fila la abres o cierras, le cambias el nombre, la mueves, la ocultas o la eliminas.",
  },
  {
    destino: "agregar-pregunta",
    titulo: "Preguntas",
    texto:
      "Con «Agregar pregunta» eliges el tipo de respuesta: texto, fecha, sí o no, o una lista de opciones. Para cambiar una pregunta, usa su lápiz.",
  },
  {
    destino: "agregar-seccion",
    titulo: "Más secciones",
    texto:
      "Agrega las secciones que necesites. La plantilla base es solo un punto de partida.",
  },
  {
    destino: "vista-previa",
    titulo: "Vista previa en vivo",
    texto:
      "Aquí ves el formulario tal como saldrá al descargarlo. Cambia al momento con cada cosa que hagas.",
  },
  {
    destino: "deshacer",
    titulo: "Deshacer y rehacer",
    texto:
      "Si te equivocas, «Deshacer» recupera el último cambio, incluso una sección o pregunta eliminada. También funciona con Ctrl+Z.",
  },
  {
    destino: "descargar",
    titulo: "Descargar",
    texto:
      "Cuando esté listo, descárgalo como archivo HTML o como PDF rellenable para enviarlo al cliente. También puedes bajar una copia de la plantilla.",
  },
  {
    destino: "recorrido",
    titulo: "Vuelve a verlo cuando quieras",
    texto: "Este botón repite el recorrido del editor.",
  },
];
