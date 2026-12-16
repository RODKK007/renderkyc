# RenderKYC

Generador visual de formularios KYC (debida diligencia) para una
administradora de inversiones en Panamá, regulada por la SMV. Permite crear,
editar y exportar formularios de persona natural y persona jurídica **sin
escribir código**: el formulario se arma con secciones y preguntas desde un
editor visual, y se exporta a HTML y a PDF rellenable.

> Estado: versión de entrega (proyecto final de Tópicos Especiales II, UTP).
> Incluye acceso de usuarios, editor visual con vista previa en vivo,
> exportación a HTML y a PDF rellenable, y formularios guardados en Supabase.
> Especificación en [`docs/specs/`](docs/specs/) e historial en
> [`CHANGELOG.md`](CHANGELOG.md).

**Versión publicada:** <https://renderkyc.vercel.app>

## Tecnologías

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Vitest ·
Supabase (Auth + Postgres) · Zod · pdf-lib · Vercel

## Arquitectura

Un solo objeto `Formulario` (validado con Zod en
`src/lib/template/schema.ts`) es la fuente de verdad: el editor lo cambia y
la vista previa y las dos exportaciones lo leen, sin formatos propios.

```mermaid
flowchart LR
  U["Personal de finanzas<br/>(navegador)"]

  subgraph Vercel["Next.js 16 en Vercel"]
    P["proxy.ts<br/>sesión y rutas protegidas"]
    A["Acceso<br/>/login · /registro · /auth/confirm"]
    L["Mis formularios<br/>/formularios"]
    E["Editor + vista previa en vivo<br/>/formularios/[id]"]
    M[("Modelo único<br/>Formulario (Zod)")]
    X["Exportación (en el navegador)<br/>HTML · PDF rellenable (pdf-lib)"]
    R["Listas precargadas<br/>país · identificación · origen de fondos"]
  end

  subgraph Supabase
    AU["Auth<br/>usuarios y sesiones"]
    DB[("Postgres<br/>tabla formularios + RLS")]
  end

  U --> P --> A & L & E
  A <--> AU
  L & E <--> M
  M <-->|"guardar / leer<br/>(solo los del usuario)"| DB
  M --> X
  R --> E & X
  X -->|"archivo .html / .pdf"| U
```

- **Acceso:** Supabase Auth con cookies (`@supabase/ssr`). `proxy.ts`
  refresca la sesión en cada petición y manda a `/login` a quien entra sin
  sesión a `/formularios`.
- **Datos:** cada fila de `formularios` guarda el formulario completo
  (`jsonb`). La seguridad por filas (RLS) deja a cada usuario ver y cambiar
  solo los suyos; la app usa la *anon key*, nunca la `service_role`.
- **Exportación:** el HTML y el PDF se generan en el navegador desde el mismo
  objeto; no pasan por el servidor ni por Supabase.

## Requisitos

- Node.js 24 o superior
- npm 11 o superior

## Instalación

```bash
npm install
cp .env.example .env.local   # luego completa los valores de Supabase
npm run dev                  # http://localhost:3000
```

## Configurar Supabase (usuarios y formularios)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **Project Settings → API** copia la *Project URL* y la *anon / publishable
   key* en `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Nunca uses la `service_role` key.
   Define también `NEXT_PUBLIC_SITE_URL` (la URL pública del sitio): con ella
   se arma el enlace del correo de confirmación.
3. En **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:3000` (en producción, la URL de Vercel:
     `https://renderkyc.vercel.app`).
   - *Redirect URLs*: solo `http://localhost:3000/auth/confirm` y la de
     producción. No uses comodines como `*`: el enlace del correo de
     confirmación solo debe poder llevar a tus propios dominios.
4. Para pruebas, puedes crear usuarios en **Authentication → Users → Add
   user** marcando *Auto Confirm User*.
5. En **SQL Editor → New query** pega y ejecuta
   [`supabase/migrations/20261214120000_formularios.sql`](supabase/migrations/20261214120000_formularios.sql).
   Crea la tabla `formularios` con seguridad por filas (RLS): cada usuario
   ve y cambia solo sus formularios. La primera vez que alguien entra con una
   cuenta vacía, se suben los formularios que tenía guardados en ese navegador
   (solo a esa primera cuenta; si la subida se corta, se completa en la
   siguiente visita). El archivo se puede volver a ejecutar sin errores.

El servicio de correo gratuito de Supabase envía pocos correos por hora; para
uso real conviene configurar un SMTP propio.

## Comandos

| Comando              | Qué hace                                  |
| -------------------- | ----------------------------------------- |
| `npm run dev`        | Servidor de desarrollo                    |
| `npm test`           | Pruebas (Vitest)                          |
| `npm run test:watch` | Pruebas en modo observación               |
| `npm run lint`       | Revisión de estilo (ESLint)               |
| `npm run build`      | Build de producción                       |

No corras `npm run build` mientras `npm run dev` está encendido en la misma
carpeta: ambos usan `.next` y el servidor se rompe.

## Cómo usar el editor

La primera vez que entras a **Mis formularios** y al editor, un recorrido
guiado señala cada parte de la pantalla y explica para qué sirve. Puedes
saltarlo cuando quieras y volver a verlo con **Ver recorrido**.

1. Inicia sesión y, en **Mis formularios**, toca **Crear nuevo formulario**.
   Primero eliges cómo empezar: con un formulario en blanco, con la
   plantilla de persona natural o con la de persona jurídica. Justo después escribes
   el nombre del formulario. Todo se puede cambiar después.
2. En el editor, a la izquierda están las secciones. Toca el título de una
   sección para desplegar sus preguntas. Con los iconos puedes cambiar su
   nombre, subirla, bajarla, ocultarla (se conserva, pero no sale en la
   vista previa ni en las descargas) o eliminarla. Solo se pide confirmar
   al eliminar una sección que tiene preguntas.
   Si te equivocas, **Deshacer** y **Rehacer** (arriba, junto a
   **Descargar**) recuperan el cambio; también sirven Ctrl+Z y Ctrl+Y.
3. **Agregar pregunta** y el lápiz de una pregunta abren una ventana donde eliges
   el tipo (texto corto, párrafo, numérico, moneda, porcentaje, fecha, sí o no,
   lista de opciones), si es obligatoria y si solo se muestra según la
   respuesta a otra pregunta. Escape cierra la ventana sin guardar.
4. Para cambiar el orden, arrastra el asa ⠿ de una sección o pregunta (puedes
   llevar una pregunta a otra sección). Con teclado: enfoca el asa, pulsa la
   barra espaciadora, muévete con las flechas y vuelve a pulsar la barra
   espaciadora para soltar. Los botones de flecha también sirven.
5. La vista previa, a la derecha, muestra el formulario como se entregará.
   Puedes responderla para probar las preguntas condicionales; esas
   respuestas no se guardan. Desde Mis formularios también puedes abrir solo
   la vista previa.
6. Los cambios se guardan solos. Si quieres más espacio para las secciones o
   para la vista previa, arrastra la barra que las separa (o enfócala y usa
   las flechas).
7. Para entregar el formulario, toca **Descargar** (en el editor o en la
   tarjeta de Mis formularios) y elige **Archivo HTML**. Ese archivo se abre
   en cualquier navegador sin instalar nada: el cliente puede llenarlo en
   pantalla (las preguntas condicionales aparecen solas) e imprimirlo con el
   botón **Imprimir**. Si se imprime en blanco para llenar a mano, las listas
   salen con sus opciones como casillas.
8. **PDF rellenable** (recomendado para enviar al cliente): se completa en
   cualquier lector de PDF, sin imprimirlo. Las preguntas condicionales
   aparecen todas, con una nota que dice cuándo responderlas, porque la
   mayoría de los lectores de PDF no las pueden ocultar.
9. **Copia de la plantilla**: descarga un archivo (`.plantilla.json`) con el
   formulario completo, para compartirlo o guardar una versión (por ejemplo
   «KYC persona natural - dic 2026»). En **Mis formularios**, **Cargar
   plantilla** lo abre como un formulario nuevo (la copia no reemplaza al
   original).

## Alcance

- Formularios KYC de persona natural (plantilla base de 6 secciones) y
  persona jurídica, con secciones y preguntas editables.
- Tipos de pregunta: texto corto (con formato numérico, moneda o
  porcentaje), párrafo, fecha, sí/no y lista de opciones (incluye listas
  precargadas de país, tipo de identificación y origen de fondos, y la opción
  "Otra, especifique"). Las listas pueden permitir varias respuestas: se
  marcan con casillas cuadradas (las de una sola respuesta usan círculos).
  Preguntas condicionales (una lista de varias respuestas no puede
  condicionar otras preguntas).
- Exportación a HTML y a PDF rellenable; descargar y cargar la plantilla
  como archivo para compartirla o guardar una versión.

## Limitaciones conocidas

- No incluye: grupos de campos repetibles (accionistas, beneficiarios
  finales), carga de archivos ni firma dibujada a mano.
- Cada usuario ve solo sus formularios: todavía no se pueden compartir con
  otras personas de la organización.
- Si dos pestañas editan el mismo formulario a la vez, gana el último cambio
  guardado.
- En el PDF, una lista obligatoria de varias respuestas lleva el asterisco,
  pero el lector de PDF no exige marcar al menos una casilla.
- El PDF usa la fuente estándar de los lectores de PDF: cubre el español
  (tildes, ñ, ¿, ¡, «, »), pero otros símbolos o emojis se reemplazan.
- Lo que el cliente escribe en el archivo HTML no se guarda dentro del
  archivo: para conservarlo hay que imprimirlo (o guardarlo como PDF desde
  la ventana de impresión).
- La app arma los formularios; llenarlos con datos de clientes no forma parte
  de esta versión.
