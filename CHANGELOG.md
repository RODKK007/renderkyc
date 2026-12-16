# Historial de cambios

Hitos del proyecto, del más reciente al más antiguo. Cada hito tiene un tag
de git (punto de regreso seguro) y su PR en GitHub. El detalle está en los
commits (`[IA]` = hecho por un agente, `[Laurin]` = hecho a mano).

## Después de v1.0-entrega — 16 dic 2026 (PR #35 a #41)

- El recorrido guiado sale solo la primera vez: se da por visto en cuanto
  aparece, aunque se recargue o se salga de la página sin saltarlo, y se
  puede volver a ver con «Ver recorrido». En el celular, «Cerrar sesión» es
  un botón compacto con icono al lado de la inicial (44 px de alto, con
  nombre accesible); en pantallas anchas muestra el texto. El correo se
  recorta con «…» si no cabe (PR #41).
- Arquitectura original y final en `docs/specs/architecture.md`, con una
  tabla de qué cambió y por qué, y pruebas automáticas en GitHub Actions:
  cada PR y cada cambio en `main` corre ESLint y Vitest (PR #39).
- En el celular, la tarjeta del recorrido guiado ya no tapa la parte de la
  pantalla que señala (PR #37).
- Dirección pública de Vercel en el README (PR #35).

## v1.0-entrega — 16 dic 2026 (PR #21 y #23 a #27)

- Recorrido guiado dentro de la app: la primera vez que se entra a «Mis
  formularios» y al editor, la pantalla se oscurece y una tarjeta señala cada
  parte (crear, cargar, secciones, preguntas, vista previa, deshacer,
  descargar) y explica para qué sirve. Se puede saltar en cualquier momento
  (también con Escape) y volver a ver con «Ver recorrido». Se maneja con
  teclado y respeta la opción de reducir animaciones (PR #27).
- Diseño pulido, en la misma paleta blanco y negro: logotipo con la «R»,
  barra superior fija, fondo gris muy claro en «Mis formularios» con tarjetas
  blancas que se elevan al pasar el mouse, sombras suaves en tarjetas y
  ventanas, títulos más compactos y botones y campos que responden al
  pasar el mouse o presionar (PR #26).
- Las advertencias antes de eliminar (un formulario o una sección con
  preguntas) salen en una ventana propia de la app, con textos más claros:
  qué se pierde, qué preguntas de otras secciones se ven afectadas y si se
  puede deshacer. El foco empieza en «Cancelar». Los avisos del editor
  (condiciones quitadas, sección oculta, movimiento no permitido) también
  salen en una ventana, con textos que dicen qué hacer y, si el cambio se
  hizo, un botón para deshacerlo. «Formulario en blanco» es la primera
  opción al crear (PR #25).
- Sección PEP según la Ley 23 de 2015: la condición de PEP cubre los dos
  años después de dejar el cargo, «Cónyuge» en vez de «Cónyuge o pareja» y
  «Estrecho colaborador», el término de la ley. Solo cambia la plantilla de
  los formularios nuevos (PR #21).
- Ajustes de uso (revisión del director, 15 dic 2026): al crear un formulario
  se elige primero plantilla o en blanco y luego el nombre; crear otro
  formulario ya no se queda bloqueado y, si falla, sale un mensaje claro;
  botones «Deshacer» y «Rehacer» en el editor; ocultar una sección sin
  eliminarla; menos confirmaciones al eliminar; mensajes claros en el correo
  de «Crear cuenta» (PR #24).
- `docs/specs/data-model.md` con el modelo de datos, y el ai-log nombrado en el
  índice de las specs (PR #23).
- Specs, historial y README al día para la entrega.

## v0.8-plantilla-archivo — 14 dic 2026 (PR #17 y #19)

- Descargar la plantilla como archivo y cargarla en «Mis formularios» como
  copia nueva (PR #19).
- Documentación de la entrega: diagrama de arquitectura en el README,
  `docs/specs/` y este historial (PR #17).

## v0.7-supabase — 14 dic 2026 (PR #15)

- Los formularios se guardan en Supabase: tabla `formularios` con seguridad
  por filas (cada usuario ve solo los suyos).
- La primera vez, una cuenta vacía recibe los formularios guardados en ese
  navegador.

## v0.6-parrafos — 14 dic 2026 (PR #13)

- Los cuadros de párrafo de la vista previa y del HTML no se salen de su
  tarjeta y crecen con el texto, también al imprimir.

## v0.5-exportar-pdf — 14 dic 2026 (PR #12)

- Descarga del formulario como PDF rellenable (pdf-lib), con casillas,
  listas desplegables, notas para las condicionales y descripción de cada
  campo para lectores de pantalla.
- Listas que permiten varias respuestas (casillas cuadradas) en el editor,
  la vista previa, el HTML y el PDF.
- Al guardar una pregunta con errores, la vista va al primer campo con
  error.

## v0.4-exportar-html — 14 dic 2026 (PR #9)

- Ventana «Descargar formulario» y exportación a un archivo HTML
  independiente, con condicionales, «Otra, especifique» e impresión.

## v0.3-diseno — 14 dic 2026 (PR #7)

- Rediseño monocromático según el diseño de referencia (fuente Inter,
  contraste ajustado).
- Editar preguntas en una ventana emergente, reordenar arrastrando (también
  entre secciones y con el teclado) y paneles de ancho ajustable.

## v0.2-login-editor — 14 dic 2026 (PR #3 y #5)

- Acceso con Supabase Auth: iniciar sesión, crear cuenta con confirmación
  por correo, rutas protegidas.
- Editor visual de secciones y preguntas con vista previa en vivo,
  plantillas base de persona natural y jurídica, listas precargadas y
  preguntas condicionales.

## Base del proyecto

- Next.js 16, TypeScript, Tailwind CSS, Vitest y componentes visuales
  compartidos (botón, campo, tarjeta).
