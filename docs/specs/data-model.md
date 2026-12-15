# Data model — modelo de datos

Un solo objeto, `Formulario`, representa un formulario completo. El editor,
la vista previa, la exportación HTML, el PDF rellenable y la copia de la
plantilla leen y escriben esta misma estructura. Se define y valida con Zod
en `src/lib/template/schema.ts`; los tipos de TypeScript salen de ahí.

## Diagrama

```mermaid
erDiagram
  USUARIO ||--o{ FORMULARIO : "es dueño de"
  FORMULARIO ||--|{ SECCION : contiene
  SECCION ||--o{ PREGUNTA : contiene
  PREGUNTA |o--o| PREGUNTA : "se muestra si (condición)"
  PREGUNTA }o--o| LISTA_PRECARGADA : "usa (listaPredefinida)"

  FORMULARIO {
    string id
    string titulo
    string tipoPersona "natural | juridica"
    string creadoEn "fecha ISO"
    string actualizadoEn "fecha ISO"
  }
  SECCION {
    string id
    string titulo
    boolean oculta "opcional"
  }
  PREGUNTA {
    string id
    string texto
    string tipo "5 tipos base"
    string formato "opcional"
    boolean obligatoria
    string[] opciones "opcional"
    string listaPredefinida "opcional"
    boolean permiteOtra "opcional"
    boolean seleccionMultiple "opcional"
    object condicion "opcional"
  }
  LISTA_PRECARGADA {
    string clave "pais | tipo_identificacion | origen_fondos"
  }
```

## Entidades

### Formulario

| Campo | Tipo | Regla |
| --- | --- | --- |
| `id` | texto | Único. En Supabase es un UUID |
| `titulo` | texto | No vacío |
| `tipoPersona` | `"natural"` \| `"juridica"` | Elige la plantilla base al crear |
| `secciones` | `Seccion[]` | Ids de sección y de pregunta únicos en todo el formulario |
| `creadoEn`, `actualizadoEn` | fecha ISO 8601 | |

### Seccion

| Campo | Tipo | Regla |
| --- | --- | --- |
| `id` | texto | Único en el formulario |
| `titulo` | texto | No vacío |
| `preguntas` | `Pregunta[]` | Puede estar vacía |
| `oculta` | sí/no, opcional | Si es «sí», la sección se conserva en el editor pero no sale en la vista previa ni en las descargas; las preguntas de otras secciones que dependen de ella tampoco salen |

### Pregunta

| Campo | Tipo | Regla |
| --- | --- | --- |
| `id` | texto | Único en el formulario |
| `texto` | texto | No vacío |
| `tipo` | `texto_corto` \| `parrafo` \| `fecha` \| `si_no` \| `lista_opciones` | Los 5 tipos base; no hay otros |
| `formato` | `numerico` \| `moneda` \| `porcentaje` | Solo con `texto_corto` |
| `obligatoria` | sí/no | |
| `opciones` | lista de textos | Solo en listas sin `listaPredefinida`: al menos 2, sin vacías ni repetidas |
| `listaPredefinida` | `pais` \| `tipo_identificacion` \| `origen_fondos` | Solo en listas; excluye `opciones` |
| `permiteOtra` | sí/no | Agrega «Otra, especifique» con texto libre. Solo en listas |
| `seleccionMultiple` | sí/no | Casillas cuadradas en vez de círculos. Solo en listas |
| `condicion` | `{ preguntaId, valorEsperado }` | Ver abajo |

**Variantes sin tipos nuevos.** Numérico, moneda y porcentaje son
`texto_corto` + `formato`; país, tipo de identificación y origen de fondos
son `lista_opciones` + `listaPredefinida`. El editor muestra 8 opciones al
usuario, pero el modelo guarda solo los 5 tipos base.

**Condición.** La pregunta solo se muestra si otra tiene la respuesta
`valorEsperado`. La pregunta de origen (`preguntaId`) debe estar **antes** en
el formulario, ser de sí/no o de lista de una sola respuesta, y ofrecer esa
respuesta.

## Listas precargadas

Viven en código, en `src/lib/listas-precargadas/` (`pais.ts`,
`tipo-identificacion.ts`, `origen-fondos.ts`), y **no se copian** dentro de
la pregunta: el editor, la vista previa y las exportaciones las buscan al
mostrar el formulario. Si se agrega un país, cambia en un solo lugar para
todos los formularios guardados.

## Dónde se guarda

Tabla `formularios` en Supabase (`supabase/migrations/20261214120000_formularios.sql`):

| Columna | Contenido |
| --- | --- |
| `id` | `Formulario.id` (UUID) |
| `usuario_id` | Dueño (`auth.uid()`); RLS: cada usuario solo ve y cambia sus filas |
| `titulo`, `tipo_persona` | Copias para listar sin abrir el contenido |
| `contenido` | El `Formulario` completo, en `jsonb` |
| `creado_en`, `actualizado_en` | Fechas; la lista ordena por `actualizado_en` |

La **copia de la plantilla** (archivo `.plantilla.json`) guarda el mismo
objeto dentro de `{ tipo: "renderkyc-plantilla", version: 1, exportadoEn,
formulario }`.

## Extensiones futuras (sin interfaz en esta entrega)

- **Grupo de campos repetible** (accionistas, beneficiarios finales,
  representantes legales): un tipo `grupo` con `preguntas: Pregunta[]` y
  `minimo`/`maximo` de repeticiones.
- **Carga de archivos:** un tipo `archivo` con `formatosPermitidos`.
- **Firma dibujada a mano:** un tipo `firma`.
