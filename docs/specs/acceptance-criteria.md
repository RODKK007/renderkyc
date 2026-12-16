# Acceptance criteria — criterios de aceptación

Cada criterio dice cómo se comprueba: **P** = prueba automática (Vitest, en
`tests/`), **N** = revisado a mano en el navegador antes del merge de su rama.
Una tarea se da por terminada solo con su prueba (primero en rojo, luego en
verde), la revisión en el navegador sin errores en la consola y la revisión
del diff (ver «Definición de tarea terminada» en el `CLAUDE.md`).

## 1. Acceso (PR #3)

- [x] Con correo y contraseña válidos se entra a «Mis formularios». (P, N)
- [x] Los errores se muestran junto a su campo y en español («Escribe un
      correo válido.», contraseña de 8 caracteres o más). (P)
- [x] Sin sesión, `/formularios` lleva a `/login` y, al entrar, se vuelve a
      la página pedida; `?siguiente=` no acepta otros sitios. (P)
- [x] Crear cuenta envía un correo de confirmación; su enlace lleva a
      `/auth/confirm` y de ahí a «Mis formularios». (P)
- [x] «Cerrar sesión» termina la sesión. (P, N)

## 2. Editor (PR #5 y #7)

- [x] Crear un formulario desde una ventana: primero se elige cómo empezar
      (en blanco, plantilla de persona natural de 6 secciones o de persona
      jurídica) y enseguida el nombre (PR #24). (P, N)
- [x] Agregar, renombrar, eliminar, plegar y reordenar secciones. (P, N)
- [x] Agregar y editar preguntas en una ventana emergente: el foco queda
      dentro, Escape la cierra sin guardar y el foco vuelve al botón que la
      abrió. (P, N)
- [x] Los 8 tipos que ve el usuario (texto corto, párrafo, numérico, moneda,
      porcentaje, fecha, sí o no, lista) se guardan como los 5 tipos base
      con su formato. (P)
- [x] Listas propias o preparadas, con «Otra, especifique» y con varias
      respuestas. (P, N)
- [x] Preguntas condicionales que respetan las reglas de
      [business-rules.md](business-rules.md); un movimiento que rompe una
      condición se rechaza con aviso. (P, N)
- [x] Mover preguntas arrastrando, también entre secciones y con el
      teclado. (P de la lógica, N del arrastre)
- [x] Al guardar una pregunta con errores, la ventana lleva la vista al
      primer campo con error y lo enfoca. (P, N)
- [x] La vista previa cambia al instante con cada cambio. (P, N)
- [x] Los paneles se pueden ajustar en ancho (también con el teclado). (P, N)

## 3. Exportación HTML (PR #9)

- [x] Un solo archivo que se abre sin internet, con el texto del usuario
      escapado. (P)
- [x] Las condicionales aparecen solo con su respuesta (en cadena) y quedan
      visibles si el navegador no ejecuta scripts. (P)
- [x] Botón «Imprimir» que no sale impreso; impreso en blanco, las listas
      muestran sus opciones. (P, N)
- [x] Los párrafos no se salen de su tarjeta y crecen con el texto (PR #13).
      (P, N)

## 4. Exportación PDF (PR #12)

- [x] PDF rellenable (AcroForm) con un campo por pregunta, y la descripción
      de cada campo para lectores de pantalla. (P)
- [x] Sí/no y listas cortas como casillas (círculos; cuadros si se pueden
      marcar varias), listas largas como lista desplegable. (P, N)
- [x] Obligatorias marcadas; condicionales con su nota y sin exigirse. (P, N)
- [x] Saltos de página sin pisar el pie «Página n de m», incluso con
      preguntas o palabras muy largas. (P)
- [x] Si falla, la ventana avisa y permite reintentar o descargar el HTML.
      (P)

## 5. Persistencia en Supabase (PR #15)

- [x] Crear, cambiar, recargar y ver los formularios desde la cuenta. (P, N)
- [x] Cada usuario ve y cambia solo sus formularios (RLS). (revisión de la
      migración)
- [x] La primera vez, una cuenta vacía recibe los formularios del navegador;
      si se corta, se completa después; en un navegador compartido van solo
      a la primera cuenta. (P)
- [x] Eliminar un formulario, después de confirmar en una ventana propia
      de la app (PR #25). (P, N)

## Accesibilidad y diseño (todas las pantallas)

- [x] Letra de 14 px o más en los campos, contraste mínimo de 4.5:1 en el
      texto y de 3:1 en los bordes de los controles, anillo de foco oscuro.
      (N)
- [x] Controles de 40 px o más de alto y todo operable con el teclado. (P,
      N)
- [x] Paleta blanco/negro/gris, sin color de acento, según
      `docs/design-reference/`. (N)

## 6. Plantilla como archivo (PR #19)

- [x] «Copia de la plantilla» descarga el formulario completo como archivo.
      (P, N)
- [x] «Cargar plantilla» lo abre como un formulario nuevo de la cuenta (id y
      fechas nuevas, sin reemplazar el original). (P, N)
- [x] Un archivo ajeno, con errores, demasiado grande o de una versión más
      nueva se rechaza con un mensaje claro y no guarda nada. (P, N)

## 7. Ajustes de uso y avisos (PR #24 y #25)

- [x] Si crear un formulario falla o tarda demasiado, sale un mensaje claro
      y se puede volver a intentar; los botones no quedan bloqueados, ni al
      volver a «Mis formularios». (P, N)
- [x] «Deshacer» y «Rehacer» en el editor (también Ctrl+Z y Ctrl+Y), hasta
      50 cambios; no actúan mientras se escribe en un campo ni con una
      ventana abierta. (P, N)
- [x] Ocultar una sección sin eliminarla: se conserva en el editor, pero no
      sale en la vista previa ni en las descargas, y se avisa qué preguntas
      de otras secciones dependen de ella. (P, N)
- [x] Solo se pide confirmar al eliminar un formulario o una sección con
      preguntas. La ventana dice qué se pierde, qué preguntas de otras
      secciones cambian y si se puede deshacer; el foco empieza en
      «Cancelar». (P, N)
- [x] Al eliminar una pregunta o una sección vacía no se pregunta: un
      mensaje en el editor ofrece deshacerlo. (P, N)
- [x] Los avisos del editor (condiciones quitadas, sección oculta,
      movimiento no permitido) salen en una ventana con «Entendido» y, si el
      cambio se hizo, «Deshacer». (P, N)
- [x] El correo de «Crear cuenta» muestra su error junto al campo y lo
      quita al corregirlo. (P, N)

## 8. Diseño y recorrido guiado (PR #26, #27, #37 y #41)

- [x] Diseño pulido en la misma paleta blanco y negro: logotipo, barra
      superior fija, tarjetas y ventanas con sombras suaves. (N)
- [x] La primera vez que se entra a «Mis formularios» y al editor, un
      recorrido guiado oscurece la página, resalta cada parte y explica para
      qué sirve, con «Paso n de m». (P, N)
- [x] El recorrido se puede saltar en cualquier momento (también con
      Escape), no vuelve a salir solo y se repite con «Ver recorrido». (P, N)
- [x] Se salta los pasos cuyo elemento no está en la página, se maneja con
      el teclado, devuelve el foco al botón que lo abrió y respeta «reducir
      animaciones». (P)
- [x] En el celular, la tarjeta del recorrido no tapa la parte que señala.
      (P, N)
- [x] El recorrido sale solo una vez, aunque se recargue o se salga de la
      página sin saltarlo. (P, N)
- [x] En el celular, «Cerrar sesión» es un botón compacto con icono, de
      44 px de alto y con nombre accesible; en pantallas anchas muestra el
      texto. (P, N)
