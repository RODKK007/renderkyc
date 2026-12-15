# API — rutas, acciones e interfaces

RenderKYC no expone una API pública propia: el navegador habla con Next.js
(páginas y acciones del servidor) y con Supabase (Auth y la tabla
`formularios`, protegida por RLS).

## Páginas

| Ruta | Acceso | Qué muestra |
| --- | --- | --- |
| `/login` | sin sesión | Iniciar sesión; acepta `?siguiente=<ruta interna>` |
| `/registro` | sin sesión | Crear cuenta |
| `/formularios` | con sesión | Mis formularios: crear, editar, vista previa, descargar, eliminar |
| `/formularios/[id]` | con sesión | Editor con vista previa en vivo |
| `/formularios/[id]/vista-previa` | con sesión | Solo la vista previa |

Con sesión, `/login` y `/registro` llevan a `/formularios`; sin sesión,
`/formularios/*` lleva a `/login?siguiente=…`.

## Ruta de servidor

`GET /auth/confirm` — destino del enlace del correo de confirmación.

- Parámetros: `?code=` (formato por defecto de Supabase) o
  `?token_hash=&type=`.
- Si la confirmación sale bien, redirige a `/formularios`; si no, a
  `/login?error=confirmacion`.

## Acciones del servidor (`src/lib/auth/acciones.ts`)

| Acción | Recibe (FormData) | Resultado |
| --- | --- | --- |
| `iniciarSesion` | `correo`, `contrasena`, `siguiente` | Redirige a `siguiente` (solo rutas internas) o a `/formularios`; si falla, devuelve errores por campo o un mensaje |
| `registrarse` | `correo`, `contrasena`, `confirmacion` | Crea la cuenta y envía el correo de confirmación (enlace a `NEXT_PUBLIC_SITE_URL/auth/confirm`) |
| `cerrarSesion` | — | Cierra la sesión y redirige a `/login` |

## Tabla `formularios` (Supabase)

Definida en `supabase/migrations/20261214120000_formularios.sql`.

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `uuid` (clave) | El mismo `id` del formulario |
| `usuario_id` | `uuid` | Dueño; lo pone la base (`auth.uid()`); se borra con el usuario |
| `titulo` | `text` | Copia del título, para listar |
| `tipo_persona` | `text` | `natural` o `juridica` |
| `contenido` | `jsonb` | El `Formulario` completo |
| `creado_en`, `actualizado_en` | `timestamptz` | La lista ordena por `actualizado_en` (más reciente primero) |

RLS activado, con políticas para `authenticated`: ver, crear, cambiar y
eliminar solo donde `auth.uid() = usuario_id`.

## Interfaces internas

```ts
// src/lib/almacen/formularios.ts
interface AlmacenFormularios {
  listar(): Promise<Formulario[]>;            // del más reciente al más antiguo
  obtener(id: string): Promise<Formulario | null>;
  guardar(formulario: Formulario): Promise<void>; // valida con Zod; crea o actualiza
  eliminar(id: string): Promise<void>;
}

// src/lib/almacen/app.ts — el que usa la app (Supabase + subida única)
almacenApp(): AlmacenFormularios

// src/lib/export/html.ts y pdf.ts — generados en el navegador
generarHtml(f: Formulario): string
generarPdf(f: Formulario): Promise<Uint8Array>

// src/lib/export/json.ts — plantilla como archivo
exportarPlantilla(f: Formulario): string // { tipo: "renderkyc-plantilla", version: 1, exportadoEn, formulario }
importarPlantilla(texto: string): { ok: true; formulario: Formulario } | { ok: false; error: string }
nombreArchivo(titulo: string, extension: string): string // "kyc-persona-natural.pdf"
```

El modelo `Formulario` (secciones, preguntas, tipos, formato, listas,
condiciones) está documentado en el `CLAUDE.md` y en
`src/lib/template/schema.ts`.

## Variables de entorno

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y
`NEXT_PUBLIC_SITE_URL` (ver `.env.example`). Nunca la `service_role` key.
