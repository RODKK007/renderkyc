# Architecture — cómo está construido

El diagrama general está en el [README](../../README.md#arquitectura).

## Piezas

| Pieza | Dónde | Qué hace |
| --- | --- | --- |
| Next.js 16 (App Router) + React 19 | `src/app/` | Páginas, acciones del servidor y la ruta de confirmación de correo |
| `proxy.ts` | `src/proxy.ts`, `src/lib/supabase/proxy.ts` | Refresca la sesión en cada petición y protege `/formularios` |
| Acceso | `src/lib/auth/`, `src/components/auth/` | Iniciar sesión, crear cuenta y cerrar sesión con Supabase Auth |
| Modelo único | `src/lib/template/schema.ts` | Esquema Zod de `Formulario`; de él salen los tipos de TypeScript |
| Plantillas base | `src/lib/template/default-kyc.ts` | Persona natural (6 secciones) y persona jurídica |
| Operaciones | `src/lib/template/operaciones.ts`, `condiciones.ts` | Agregar, mover y eliminar secciones y preguntas, y mantener válidas las condiciones |
| Listas precargadas | `src/lib/listas-precargadas/` | País, tipo de identificación y origen de fondos (fuente única) |
| Editor | `src/components/editor/` | Secciones plegables, ventana de pregunta, arrastrar y soltar, paneles ajustables, deshacer y rehacer (`estado.ts`) |
| Ventanas | `src/components/ui/Dialogo.tsx`, `DialogoConfirmar.tsx` | Ventanas modales sobre `<dialog>`: preguntas, confirmaciones y avisos |
| Recorrido guiado | `src/lib/recorrido/`, `src/components/recorrido/` | Pasos del recorrido de cada pantalla (datos), posición de la tarjeta y recuerdo de si ya se vio |
| Vista previa | `src/components/preview/` | Muestra el formulario como lo verá el cliente |
| Exportación | `src/lib/export/`, `src/components/exportar/` | HTML independiente, PDF rellenable (pdf-lib) y copia de la plantilla como archivo, generados en el navegador |
| Almacén | `src/lib/almacen/` | Interfaz `AlmacenFormularios`; implementación en Supabase y subida única desde el navegador |
| Base de datos | `supabase/migrations/` | Tabla `formularios` con seguridad por filas (RLS) |

## Flujo de datos

1. `proxy.ts` revisa la sesión. Sin sesión, `/formularios` redirige a
   `/login?siguiente=…`; con sesión, `/login` y `/registro` redirigen a
   `/formularios`.
2. La lista y el editor piden los formularios al almacén (`almacenApp()`),
   que consulta Supabase con la sesión del usuario.
3. El editor cambia el objeto `Formulario` con funciones puras
   (`operaciones.ts`); cada cambio actualiza la vista previa al instante y se
   guarda solo (autoguardado).
4. Al descargar, `generarHtml` o `generarPdf` arman el archivo desde el mismo
   objeto y el navegador lo descarga; pdf-lib se carga solo cuando se pide
   el PDF.

## Decisiones

- **Un solo modelo de datos.** El editor, la vista previa y las dos
  exportaciones leen la misma estructura; ninguna inventa su formato.
- **Tipos acotados.** Hay 5 tipos de pregunta base; numérico, moneda y
  porcentaje son `formato` de texto corto; las listas preparadas son
  `listaPredefinida`, y las de varias respuestas son `seleccionMultiple`.
- **Listas en código, no copiadas.** Una lista preparada se guarda solo por
  su nombre y se resuelve al mostrarla: si cambia (por ejemplo, un país
  nuevo), cambia en todos los formularios.
- **Formulario completo en `jsonb`.** Una fila por formulario, validada con
  Zod al leer y al guardar: el modelo puede crecer sin migrar columnas.
- **Exportación en el navegador.** No hay servidor de archivos ni costo por
  descarga; los datos no salen del equipo del usuario.
- **Recorrido dirigido por datos.** Los pasos del recorrido guiado son una
  lista en `pasos.ts` que señala elementos marcados con `data-recorrido`; si
  cambia una pantalla, se cambia la lista, no el componente.
- **Almacén detrás de una interfaz.** Se empezó con `localStorage` y se pasó
  a Supabase sin tocar el editor ni la lista.

## Seguridad

- La app usa la *anon key*; nunca la `service_role` key ni la contraseña de
  la base de datos. Las credenciales van en `.env.local` (ignorado por git).
- RLS en `formularios`: cada usuario ve, crea, cambia y elimina solo sus
  filas. El dueño lo pone la base de datos (`auth.uid()`), no el cliente.
- El texto del usuario se escapa en el HTML exportado (no se puede inyectar
  código), y `?siguiente=` solo acepta rutas internas (sin redirección
  abierta).
- El enlace del correo de confirmación usa `NEXT_PUBLIC_SITE_URL`, no los
  encabezados de la petición.

## Pruebas

Vitest con jsdom y Testing Library (`tests/`): lógica del modelo,
operaciones, exportaciones (el PDF generado se vuelve a abrir con pdf-lib),
almacenes (con un cliente falso de Supabase) y componentes.
