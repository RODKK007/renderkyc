# Business rules — reglas del formulario

Las reglas de datos se validan con Zod en `src/lib/template/schema.ts`; las
de edición, en `src/lib/template/operaciones.ts` y `condiciones.ts`. Los
mensajes que ve el usuario están en español simple.

## Formulario

- Tiene título (no vacío), tipo de persona (`natural` o `juridica`),
  secciones, y fechas de creación y de último cambio.
- Se crea **en blanco** (sin secciones, eligiendo persona natural o
  jurídica) o desde una plantilla base: **persona natural** (Datos
  personales, Actividad económica, Perfil financiero, Persona expuesta
  políticamente, Perfil del inversionista, Declaración jurada y firma) o
  **persona jurídica** (plantilla mínima). Primero se elige cómo empezar y
  luego el nombre. Todo se puede cambiar después.
- No puede haber dos secciones ni dos preguntas con el mismo identificador.

## Secciones

- Tienen título (no vacío) y una lista de preguntas (puede estar vacía).
- Se pueden agregar, renombrar, ocultar, eliminar, plegar y reordenar
  (arrastrando o con «Subir»/«Bajar»).
- Una sección **oculta** se conserva en el editor, pero no sale en la vista
  previa ni en las descargas. Tampoco salen las preguntas de otras secciones
  que dependen de una de sus preguntas, porque nunca se podrían activar; al
  ocultarla se avisa cuáles son.
- Eliminar una sección con preguntas pide confirmar en una ventana, que dice
  cuántas preguntas se pierden y qué condiciones de otras secciones se
  quitan. Una sección vacía se elimina sin preguntar.

## Preguntas

- Tienen texto (no vacío), tipo y si son obligatorias.
- **Tipos base (5):** texto corto, párrafo, fecha, sí/no y lista de opciones.
- **Formato** (solo texto corto): número, moneda (B/.) o porcentaje (%).
- **Listas:**
  - se usa una lista preparada (país, tipo de identificación, origen de
    fondos) **o** opciones propias, no las dos;
  - las opciones propias son al menos 2, sin vacías y sin repetidas (sin
    distinguir mayúsculas);
  - pueden agregar «Otra, especifique», que pide un texto libre;
  - pueden permitir **varias respuestas** (casillas cuadradas); las de una
    sola respuesta usan círculos;
  - opciones, lista preparada, «Otra» y varias respuestas solo aplican a
    preguntas de lista.
- Las preguntas se pueden mover entre secciones (arrastrando, también con el
  teclado).
- Eliminar una pregunta no pide confirmar: el editor muestra que se eliminó
  y ofrece deshacerlo.

## Preguntas condicionales

- Una pregunta puede mostrarse solo si otra tiene una respuesta dada
  (ejemplo: «Cargo público» solo si «¿Es PEP?» = «Sí»).
- La pregunta de la que depende debe estar **antes** en el formulario y ser
  de **sí/no** o de **lista de una sola respuesta**; la respuesta esperada
  debe existir en ella.
- Si se mueve una pregunta y la condición quedaría antes de su origen, el
  movimiento se rechaza con un aviso.
- Si la pregunta de origen se elimina, cambia de tipo, pasa a varias
  respuestas o deja de ofrecer la respuesta esperada, la condición se quita
  y se avisa.
- En la vista previa y en el HTML las condicionales se ocultan hasta que se
  cumple la condición (en cadena). En el PDF se muestran todas, con la nota
  «Responda solo si…», y no se exigen, porque la mayoría de los lectores de
  PDF no ejecutan scripts.

## Exportaciones

- **HTML:** un solo archivo independiente, sin conexión a internet. No
  envía respuestas (se llena y se imprime). Las obligatorias llevan * y se
  marcan como requeridas para el navegador y los lectores de pantalla;
  «Especifique» se marca como requerido solo si se eligió «Otra», y en una
  lista obligatoria de varias respuestas basta con marcar una casilla. Al imprimirlo en blanco, las listas de hasta 15
  opciones muestran sus opciones como casillas y las más largas, una línea.
- **PDF rellenable:** un campo por pregunta, con su texto como descripción
  para lectores de pantalla; sí/no y listas de hasta 12 opciones como
  casillas (círculos o cuadros); listas más largas como lista desplegable
  (o recuadro de varias opciones); párrafos con letra de tamaño automático;
  saltos de página y pie «Página n de m». Los caracteres que la fuente
  estándar no tiene se reemplazan.
- Los cuadros de párrafo no se salen de su tarjeta y crecen con el texto,
  también al imprimir.

## Plantilla como archivo

- La copia guarda el formulario completo con la marca
  `renderkyc-plantilla` y su versión (hoy, 1).
- Al cargarla se valida con las mismas reglas del formulario. Se rechaza si
  no es una plantilla de RenderKYC, si es de una versión más nueva, si tiene
  errores (se dice cuál) o si pesa más de 2 MB.
- Se carga como un formulario **nuevo** (id y fechas nuevas); se conservan
  los ids de secciones y preguntas, que usan las condiciones.

## Deshacer y avisos

- «Deshacer» y «Rehacer» cubren los últimos 50 cambios del formulario
  (también Ctrl+Z y Ctrl+Y o Ctrl+Mayús+Z). No actúan mientras se escribe en
  un campo, porque ahí deshacen el texto, ni con una ventana abierta.
- Un cambio con consecuencias (condiciones que se quitan, preguntas que dejan
  de salir) o que no se permite se explica en una ventana. Si el cambio se
  hizo, la ventana ofrece deshacerlo.
- Eliminar un formulario pide confirmar y no se puede deshacer; la ventana
  sugiere descargar antes una copia de la plantilla.

## Recorrido guiado

- La primera vez que se entra a «Mis formularios» y al editor se muestra un
  recorrido que señala cada parte de la pantalla. Se da por visto en cuanto
  sale solo, aunque no se cierre con «Saltar», y eso se recuerda en ese
  navegador: no vuelve a salir solo al recargar ni al volver a entrar.
- Se puede saltar en cualquier paso y repetir con «Ver recorrido». Los
  pasos están en `src/lib/recorrido/pasos.ts`; un paso cuyo elemento no está
  en la página se salta.

## Guardado y acceso

- Los cambios se guardan solos; si falla, el editor lo dice.
- Cada usuario ve, cambia y elimina solo sus formularios.
- La primera vez que alguien entra con una cuenta vacía, se suben a su
  cuenta los formularios guardados en ese navegador (solo a esa primera
  cuenta, sin borrarlos del navegador).
- Contraseña de al menos 8 caracteres; la cuenta se confirma por correo.
