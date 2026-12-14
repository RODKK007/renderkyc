# RenderKYC

Generador visual de formularios KYC (debida diligencia) para una
administradora de inversiones en Panamá, regulada por la SMV. Permite crear,
editar y exportar formularios de persona natural y persona jurídica **sin
escribir código**: el formulario se arma con secciones y preguntas desde un
editor visual, y se exporta a HTML y a PDF rellenable.

> Estado: en desarrollo (proyecto final de Tópicos Especiales II, UTP).
> Por ahora existe la base del proyecto: Next.js, pruebas y componentes
> visuales compartidos.

## Tecnologías

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Vitest ·
Supabase (Auth + Postgres) · Zod · pdf-lib · Vercel

## Requisitos

- Node.js 24 o superior
- npm 11 o superior

## Instalación

```bash
npm install
cp .env.example .env.local   # luego completa los valores de Supabase
npm run dev                  # http://localhost:3000
```

## Configurar Supabase (acceso de usuarios)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **Project Settings → API** copia la *Project URL* y la *anon / publishable
   key* en `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Nunca uses la `service_role` key.
   Define también `NEXT_PUBLIC_SITE_URL` (la URL pública del sitio): con ella
   se arma el enlace del correo de confirmación.
3. En **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:3000` (en producción, la URL de Vercel).
   - *Redirect URLs*: solo `http://localhost:3000/auth/confirm` y la de
     producción. No uses comodines como `*`: el enlace del correo de
     confirmación solo debe poder llevar a tus propios dominios.
4. Para pruebas, puedes crear usuarios en **Authentication → Users → Add
   user** marcando *Auto Confirm User*.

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

## Alcance

- Formularios KYC de persona natural (plantilla base de 6 secciones) y
  persona jurídica, con secciones y preguntas editables.
- Tipos de pregunta: texto corto (con formato numérico, moneda o
  porcentaje), párrafo, fecha, sí/no y lista de opciones (incluye listas
  precargadas de país, tipo de identificación y origen de fondos, y la opción
  "Otra, especifique"). Preguntas condicionales.
- Exportación a HTML y a PDF rellenable; exportar/importar la plantilla como
  archivo para compartirla.

## Limitaciones conocidas

- No incluye: grupos de campos repetibles (accionistas, beneficiarios
  finales), carga de archivos ni firma dibujada a mano.
- La app arma los formularios; llenarlos con datos de clientes no forma parte
  de esta versión.
