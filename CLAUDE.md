# RenderKYC

Generador visual de formularios KYC (tipo RenderCV, sin código) para una
administradora de inversiones en Panamá, regulada por la SMV. Permite crear,
editar y exportar formularios de debida diligencia para persona natural y
persona jurídica, sin que el usuario final (personal de finanzas/legal, no
técnico) tenga que escribir código.

Hoy estos formularios se hacen a mano en Word. El personal que los prepara
no tiene conocimientos técnicos, así que armar y modificar tablas y casillas
es lento y propenso a errores, y los requisitos regulatorios cambian cada
pocos meses, obligando a rehacer el formulario cada vez. RenderKYC resuelve
eso con un editor visual dirigido por datos.

Proyecto final individual de Tópicos Especiales II (DSaIA-241, Prof. Regis
Rivera, UTP). Entrega: 16/12/2026, 5:30 p.m. (MS Teams, assignment "Proyecto
Final"). Presentación el mismo día, 6:30–8:30 p.m., Salón 3-320. Tema del
curso: usar IA generativa y agentes para acelerar el desarrollo sin
sacrificar calidad. La IA se usa principalmente en el PROCESO de desarrollo
(este archivo, skills, pruebas), no necesariamente dentro del producto final.

## Stack técnico

- Next.js (App Router) + React + TypeScript
- Supabase (Auth + Postgres)
- Zod para validación de esquemas
- pdf-lib para generar PDF rellenable (AcroForm)
- Vercel para despliegue
- Vitest para pruebas
- GitHub para control de versiones
- No usar Clerk (se descartó a favor de Supabase Auth)

## Alcance actualizado (14 dic 2026)

- Formularios KYC visuales para una administradora de inversiones, tanto
  persona natural como persona jurídica, bajo el marco de la SMV de Panamá.
- El formulario de persona natural (el principal para esta entrega) parte de
  una plantilla base de 6 secciones: Datos personales, Actividad económica,
  Perfil financiero, Persona expuesta políticamente (PEP), Perfil del
  inversionista y Declaración jurada y firma.
- Las secciones del formulario son editables por el usuario (agregar, editar,
  renombrar, eliminar secciones): la plantilla base es solo el punto de
  partida, no un formulario cerrado. Esto es intencional: en la práctica el
  tipo de secciones/títulos cambia según el sector de la entidad y con
  cierta frecuencia.
- Nueva sección: "Perfil del inversionista", con fuente de ingresos,
  experiencia inversora, tolerancia al riesgo, objetivos de inversión y
  capacidad financiera (Art. 17, Texto Único del Acuerdo 05-2014 de la SMV,
  mod. 2018). Se construye enteramente con los tipos de pregunta ya
  existentes, no requiere un tipo nuevo.
- Tipos de pregunta para esta entrega: los 5 tipos base (texto corto,
  párrafo, fecha, sí/no, lista de opciones) más variantes de formato dentro
  de texto corto (numérico, moneda, porcentaje) y listas precargadas nuevas
  dentro de lista de opciones (país, tipo de identificación, origen de
  fondos), todas con soporte para la opción "Otra, especifique" con texto
  libre, y la opción "Permitir varias respuestas" (selección múltiple, con
  casillas cuadradas; las de una sola respuesta usan círculos). Se agrega también el campo condicional (mostrar/ocultar una
  pregunta según la respuesta de otra), necesario para el caso de PEP.
- La edición de preguntas (agregar/editar) se hace en una ventana emergente
  sobre el editor (no en una ruta aparte), como en
  `docs/design-reference/4-editar-pregunta.png`: el foco queda dentro de la
  ventana, Escape la cierra sin guardar y, al cerrarse, el foco vuelve al
  botón que la abrió. (Decisión del director, 14 dic 2026; reemplaza la
  versión anterior "en línea, debajo de la pregunta".)
- Fuera de alcance para esta entrega — documentar en el modelo de datos como
  extensión futura, no construir interfaz: grupo de campos repetible
  (accionistas, beneficiarios finales, representantes legales de persona
  jurídica), carga de archivos, firma digital dibujada a mano. Ver también
  "Explícitamente fuera de alcance" más abajo.

## Explícitamente fuera de alcance (no construir sin confirmar primero)

- Módulo de reportes o informes.
- Importación de datos desde un PDF externo (OCR / detección de campos).
- Un modo YAML/JSON sincronizado con el editor visual: el editor visual es
  la única forma de edición. Sí se exporta/importa la plantilla completa
  como archivo JSON para compartirla o versionarla manualmente (ej. "KYC
  persona natural - dic 2026"), pero eso no es un editor de texto paralelo.
- Versionado automático de la plantilla con migración de datos.
- Cualquier funcionalidad de IA generativa dentro del producto (chat,
  generación de preguntas, etc.): la IA se usa para desarrollar, no como
  feature del producto, salvo que se indique lo contrario.
- Llenado de formularios con datos de clientes dentro de la app: es una
  funcionalidad adicional, NO asegurada; no asumir que se va a construir a
  menos que se pida explícitamente.
- n8n u otras automatizaciones externas.

Si una tarea pedida se sale de este alcance, señalarlo en vez de asumir que
se debe ampliar el proyecto.

## Modelo de datos

Un solo objeto de datos representa un formulario completo. El editor, la
vista previa en vivo y las dos exportaciones (HTML y PDF rellenable) deben
leer y escribir exactamente esta misma estructura — ninguna rama debe
inventar su propio formato:

```ts
type TipoPregunta =
  | "texto_corto" | "parrafo" | "fecha" | "si_no" | "lista_opciones";

type FormatoTexto = "numerico" | "moneda" | "porcentaje"; // solo si tipo === "texto_corto"

type ListaPredefinida = "pais" | "tipo_identificacion" | "origen_fondos"; // solo si tipo === "lista_opciones"

interface Pregunta {
  id: string;
  texto: string;
  tipo: TipoPregunta;
  formato?: FormatoTexto;              // variante de formato de "texto_corto"
  obligatoria: boolean;
  opciones?: string[];                 // solo si tipo === "lista_opciones" y no hay listaPredefinida
  listaPredefinida?: ListaPredefinida; // solo si tipo === "lista_opciones"
  permiteOtra?: boolean;               // opción "Otra, especifique" — solo lista_opciones
  seleccionMultiple?: boolean;         // se pueden marcar varias opciones — solo lista_opciones
  condicion?: {
    preguntaId: string;       // de qué otra pregunta depende
    valorEsperado: string;    // respuesta que activa esta pregunta
  };
}

interface Seccion {
  id: string;
  titulo: string;
  preguntas: Pregunta[];
  oculta?: boolean;   // oculta: se conserva en el editor, pero no sale en la
                      // vista previa ni en las descargas (HTML/PDF)
}

interface Formulario {
  id: string;
  titulo: string;
  tipoPersona: "natural" | "juridica";
  secciones: Seccion[];
  creadoEn: string;
  actualizadoEn: string;
}
```

Numérico, moneda y porcentaje no son tipos aparte: son el campo `formato`
sobre `"texto_corto"`. País, tipo de identificación y origen de fondos
tampoco son tipos aparte: son el campo `listaPredefinida` sobre
`"lista_opciones"`. Cuando `listaPredefinida` está presente, `opciones` NO
se usa ni se guarda en el formulario: la lista real de valores se busca en
código, en `lib/listas-precargadas/` (ver "Estructura de carpetas"), y la
resuelven el editor, la vista previa y las exportaciones en el momento de
mostrar el formulario — no se copia dentro de la pregunta. Así la lista
vive en un solo lugar: si cambia algo (por ejemplo se agrega un país), se
actualiza una vez y afecta a todos los formularios existentes, sin
duplicar cientos de opciones dentro de cada plantilla guardada en
Supabase. El campo `opciones` solo se usa para listas hechas a mano por el
usuario, cuando no hay `listaPredefinida`. Esto mantiene `TipoPregunta` en
los 5 tipos base; el editor, la vista previa y las exportaciones leen
`formato`/`listaPredefinida` para decidir cómo validar y renderizar cada
pregunta, sin inventar tipos nuevos.

## Estructura de carpetas

```
src/
  app/
    (auth)/login/page.tsx        Módulo de acceso
    formularios/page.tsx         Lista de formularios
    formularios/[id]/page.tsx    Editor + vista previa en vivo
  components/
    editor/                      Componentes del editor de secciones y preguntas
    preview/                     Componentes de la vista previa del documento
    exportar/                    Ventana "Descargar formulario" (HTML / PDF)
  lib/
    template/schema.ts           Esquema Zod de la plantilla
    template/default-kyc.ts      Plantilla base (secciones iniciales, editables)
    listas-precargadas/          Listas maestras: pais.ts, tipo-identificacion.ts,
                                  origen-fondos.ts (fuente única, no se copian
                                  dentro de la pregunta — ver "Modelo de datos")
    export/html.ts               Exportación HTML
    export/pdf.ts                PDF rellenable con pdf-lib
    export/json.ts               Exportar/importar plantilla
    supabase/client.ts           Cliente Supabase (navegador)
    supabase/server.ts           Cliente Supabase (servidor)
tests/                           Pruebas Vitest
supabase/migrations/             SQL de las tablas
docs/
  specs/                         outcome, architecture, business-rules,
                                  api, acceptance-criteria (ver checklist)
README.md                        Qué es, instalación, alcance y limitaciones
BITACORA.md                      AI Development Log — NO se commitea al
                                  repo (ver "Seguridad" y "Checklist de
                                  entrega")
```

## Comandos

- `npm run dev` — servidor de desarrollo
- `npm test` — pruebas Vitest (`npm run test:watch` en modo observación)
- `npm run lint` — ESLint
- `npm run build` — build de producción

Variables de entorno: copiar `.env.example` a `.env.local` (ver más abajo).

## Reglas técnicas para los agentes

- Nunca correr `next build` mientras `next dev` está encendido en la misma
  carpeta: comparten la carpeta `.next` y se rompe el servidor (ya causó un
  error 500 en producción local). Si pasa, detener los procesos, borrar
  `.next` y volver a levantar `next dev`.
- Fijar `color-scheme: light` desde el inicio del proyecto (por ejemplo en
  el `:root` del CSS global), para evitar que `create-next-app` quede en
  modo oscuro por defecto con texto ilegible sobre fondo oscuro.
- Usar siempre las versiones estables más recientes de las herramientas y
  librerías (Next.js, Supabase, pdf-lib, Zod, Vitest), no versiones o
  patrones obsoletos de tutoriales viejos; verificar cuál es la versión
  estable actual antes de instalar una librería.
- Si para cumplir el alcance hace falta una versión beta, experimental o
  "canary" de alguna herramienta, no instalarla ni usarla sin avisar antes:
  explicar la situación y el riesgo, y esperar confirmación.
- Las preguntas del formulario deben estar dirigidas por datos (la
  plantilla define qué preguntas existen), nunca hardcodeadas en los
  componentes, porque los requisitos regulatorios cambian cada pocos meses.
- Idioma de la interfaz: español, tono simple y cotidiano, pensado para
  personal sin conocimientos técnicos — evitar palabras como "JSON",
  "esquema" o "schema" en la UI; usar "preguntas", "secciones", "formulario".

## Definición de "tarea terminada"

Antes de marcar cualquier tarea como completa y hacer commit, debe cumplir
todo esto, sin excepción (también para tareas de UI, no solo lógica):

- Existe una prueba que primero falló (RED) antes de escribir el código que
  la hace pasar.
- La prueba pasa (GREEN) — todo cambio de lógica relevante (validación de
  la plantilla, armado del PDF, import/export JSON) lleva su prueba Vitest.
- Se probó manualmente en el navegador — no basta con que compile — y la
  consola no muestra errores.
- Un segundo agente (o una revisión propia como si fuera de otra persona)
  revisó el diff.
- Solo entonces: commit.

## Diseño visual

Paleta blanco/negro/gris, sin color de acento, tal como se definió en el
diseño de referencia (ver `docs/design-reference/`, capturas de cada
pantalla: Inicio, Mis formularios, Editor, Exportación):

- Fondo: `#FFFFFF`
- Texto principal: `#16181C`
- Texto secundario/muted: `#6B7280`, `#8A8F98`, `#9CA0A6` (de más a menos
  oscuro, según jerarquía)
- Bordes: `#E5E7EB` y `#D9D9D9`
- Botón primario: fondo `#16181C` (negro casi puro), texto `#FFFFFF`
- Botón secundario: fondo `#FFFFFF`, borde `#D9D9D9`, texto `#16181C`
- Tipografía: Inter (Google Fonts), pesos 400/500/600/700
- Radios de borde: ~7–10px en tarjetas y botones, 999px (píldora) en badges
  y toggles

No introducir un color de acento (azul, verde, teal, etc.) salvo que se
pida explícitamente — el diseño de referencia es intencionalmente
monocromático.

Ajuste de contraste (manda sobre la paleta, ver "Accesibilidad y
usabilidad"; contrastes medidos sobre `#FFFFFF`):

- Todo texto que haya que leer (incluidos placeholders, ayudas y fechas)
  usa como mínimo `#6B7280` (4.8:1). `#8A8F98` (3.3:1) y `#9CA0A6`
  (2.6:1) quedan solo para detalles decorativos que no transmiten
  información.
- Bordes de campos, casillas, toggles y del botón secundario: `#8A8F98`
  (3.3:1, cumple el mínimo de 3:1 para controles). `#D9D9D9` y `#E5E7EB`
  quedan solo para tarjetas, separadores y fondos.
- El anillo de foco debe verse con claridad: usar `#16181C` (o un contorno
  doble negro/blanco), no un gris claro.

Campos de texto largos (párrafo), en la vista previa y en el HTML
exportado (anotado por el director, 14 dic 2026):

- Nunca se salen del ancho de su tarjeta o columna: al redimensionarlos o
  con texto largo quedan dentro del contenedor (ancho 100 %, sin
  redimensionado horizontal).
- Los cuadros grandes se ajustan a la cantidad de texto: crecen en alto
  a medida que se escribe, en vez de mostrar una barra de desplazamiento
  interna, para que se lea todo lo escrito (también al imprimir).

## Accesibilidad y usabilidad

El formulario lo usa personal de finanzas sin conocimientos técnicos,
incluyendo personas mayores. Mantener siempre:

- Tamaño de letra legible (mínimo ~14px en campos de formulario, más en
  labels y títulos importantes).
- Buen contraste de color (texto oscuro sobre fondo claro; evitar grises muy
  claros sobre blanco).
- Botones y controles de tamaño suficiente para tocar fácilmente (mínimo
  ~40px de alto).
- Todo operable sin depender solo del mouse (tab/enter deben funcionar en
  inputs, botones y toggles).

## Variables de entorno

Variables que el proyecto necesita en `.env.local` (solo los nombres, nunca
los valores reales — ver `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` — URL pública del sitio para los enlaces de los
  correos de Supabase (no se toma de los encabezados de la petición)
- (agregar aquí cualquier otra que el proyecto real termine necesitando)

## Seguridad / qué nunca sube a git

- Nunca commitear la `service_role` key de Supabase ni la contraseña/cadena
  de conexión de la base de datos. La `anon` key y la URL del proyecto sí
  pueden ir en el cliente (están protegidas por RLS).
- Todas las credenciales van por variables de entorno: `.env.local` +
  `.gitignore`, nunca hardcodeadas en el código.
- `.gitignore` desde el primer commit debe incluir también `BITACORA.md`
  (ver más abajo) además de `.env.local`.
- Mantener un `.env.example` con valores de ejemplo (placeholders), para que
  cualquiera sepa qué variables hacen falta sin exponer las reales.
- Si una credencial se commitea por error, hay que rotarla, no solo
  borrarla del archivo: el historial de git la conserva igual.
- Nunca usar datos reales de personas (cédula real, nombre completo real,
  etc.) en datos de prueba/fixtures. Siempre datos inventados.
- Mantener el repositorio privado mientras contenga algo sensible.
- Antes de pegar cualquier cosa (errores, archivos) en un chat de IA para
  pedir ayuda, redactar/quitar primero cualquier key, token, contraseña o
  dato personal real.
- `BITACORA.md` (el AI Development Log) y cualquier nota de proceso sobre
  el uso de IA no se commitean al repositorio: van en `.gitignore` desde el
  primer commit. El plan es seguir usando este repositorio después de la
  entrega, y no conviene dejar ahí un historial permanente de cómo se
  desarrolló con IA ni de los tropiezos del proceso. Se entrega aparte,
  adjunto directamente en la entrega de MS Teams, no dentro del repo.
- Esto NO incluye el prefijo `[IA]`/`[Laurin]` de los commits ni el trailer
  `Co-Authored-By: Claude`: esos sí quedan para siempre en el historial de
  git, porque el profesor pide explícitamente "commits identificables
  (humano, agente)" y quitarlos incumpliría ese requisito. La diferencia es
  entre identificar quién hizo cada commit (se queda) y narrar el detalle
  del proceso — qué se intentó, qué falló, cómo se verificó cada tarea (se
  queda fuera del repo, en `BITACORA.md`).

## Flujo de ramas y commits

- `main` siempre debe quedar en estado desplegable.
- Ramas `feature/*` de corta duración, una por módulo, en orden de
  prioridad: login → editor de formulario (incluye su front) → exportación
  HTML → exportación PDF → persistencia en Supabase.
- El front de cada pantalla se construye junto con su lógica, dentro de la
  misma rama del módulo (están muy acoplados). Solo los elementos base
  compartidos (colores, tipografía, componentes reutilizables como
  Button/Input/Card) se definen una sola vez directamente en `main` antes de
  ramificar, porque todos los módulos los reutilizan.
- Abrir PR incluso trabajando solo, para tener un diff que revisar antes de
  mergear.
- Convención de mensajes de commit, para que quede identificable quién hizo
  el cambio (humano o agente), tal como lo pide el profesor: prefijo
  `[IA] feat: ...` / `[IA] fix: ...` para cambios hechos por un agente, y
  `[Laurin] feat: ...` / `[Laurin] fix: ...` para cambios hechos a mano.
  Mantener siempre la misma convención — esto también sirve como bitácora
  para la entrega.
- Llevar el `BITACORA.md` (AI Development Log) con una entrada por tarea
  hecha con ayuda de IA: qué se hizo, qué agente/rol la hizo, y cómo se
  verificó su calidad (pruebas, revisión). No es opcional ni lo reemplazan
  los commits: el profesor pide ambas cosas por separado — commits
  identificables y, aparte, el AI Development Log.
- Commit después de cada incremento ya revisado, no dejar que se acumulen
  varias tareas en un solo diff gigante.
- Tag de git en hitos importantes (ej. `v0.1-login-editor`) como punto de
  rollback seguro, dado el plazo fijo de entrega.

## Checklist de entrega (lo que pide el profesor)

Esto viene literal de la guía del profesor ("Aspectos Técnicos" y
"Entregar"). Nada de esto se da por hecho ni se deja para el final — cada
punto debe quedar resuelto antes de la entrega del 16/12:

- Multiagentes con rol definido (Agéntico): Laurin es el director del
  proyecto; los agentes de Claude Code apoyan en fases distintas
  (implementador, revisor, revisión final de rama) — ya en práctica, ver
  "Definición de tarea terminada".
- MCP: si se integra alguna tecnología de IA generativa o afín en el flujo
  de desarrollo (por ejemplo un MCP de GitHub o de Supabase), usar MCP para
  esa integración.
- Repositorio Git con uso de ramas: ver "Flujo de ramas y commits".
- Issues: abrir un issue breve por cada tarea o módulo antes de trabajarlo,
  aunque sea de una línea, para que quede registro.
- Commits identificables (humano, agente): convención `[IA]` / `[Laurin]`
  ya definida en "Flujo de ramas y commits".
- PRs (o equivalente), humano y/o agente: un PR por rama antes de mergear a
  `main`, incluso trabajando solo.
- Pruebas automatizadas / pruebas unitarias: Vitest, una por cada cambio de
  lógica relevante (ver "Definición de tarea terminada").
- Historial de cambios: el propio historial de commits y PRs en GitHub
  basta; opcionalmente un `CHANGELOG.md` corto con los hitos.
- Modelo de datos: ya documentado arriba, en "Modelo de datos".
- Diagrama de arquitectura (final): hacerlo al terminar el desarrollo, no al
  inicio — un diagrama simple (puede ir en el README) mostrando Next.js ↔
  Supabase ↔ exportación HTML/PDF.
- README: qué es el proyecto, cómo instalarlo y correrlo (`npm install`,
  variables de entorno, `npm run dev`), alcance y limitaciones conocidas.
- AI Development Log: el archivo `BITACORA.md` (ver "Estructura de
  carpetas") cumple este requisito — cada entrada debe decir qué tarea se
  hizo, qué agente/rol la hizo, y cómo se verificó su calidad. No se
  commitea al repo (va en `.gitignore`, ver "Seguridad"): se entrega aparte,
  adjunto directamente en la entrega de MS Teams, para no dejar en el
  historial de git datos del proceso de desarrollo que puedan afectar al
  proyecto si se sigue usando después de la entrega.
- Specs: una carpeta `docs/specs/` con al menos un documento que cubra
  outcome, architecture, business-rules, api y acceptance-criteria del
  proyecto (puede ser un solo archivo si el tiempo aprieta) — esto sí se
  commitea normalmente. El único punto de specs que NO se commitea es el
  "ai-log": es el mismo `BITACORA.md` y sigue la regla de "Seguridad" — se
  entrega aparte, no dentro del repo.
