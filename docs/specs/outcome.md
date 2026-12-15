# Outcome — qué resultado busca RenderKYC

## Problema

Una administradora de inversiones en Panamá, regulada por la Superintendencia
del Mercado de Valores (SMV), debe aplicar formularios de debida diligencia
(KYC) a cada cliente, persona natural o jurídica. Hoy esos formularios se
arman a mano en Word:

- quien los prepara (personal de finanzas y legal) no tiene conocimientos
  técnicos, y armar tablas y casillas es lento y propenso a errores;
- los requisitos regulatorios cambian cada pocos meses, y cada cambio obliga
  a rehacer el formulario.

## Para quién

- **Usuario principal:** personal de finanzas y cumplimiento, sin
  conocimientos técnicos, incluidas personas mayores. Necesita letra legible,
  buen contraste, controles grandes y poder usar todo con el teclado.
- **Destinatario final:** el cliente de la administradora, que recibe el
  formulario como archivo HTML o PDF rellenable.

## Resultado esperado

1. Armar un formulario KYC completo **sin escribir código**, partiendo de una
   plantilla base (persona natural: 6 secciones, incluida «Perfil del
   inversionista» según el Art. 17 del Acuerdo 05-2014 de la SMV) y
   cambiando secciones y preguntas libremente.
2. Ver el resultado **en vivo** mientras se edita.
3. Entregarlo al cliente como **HTML** (se llena en cualquier navegador y se
   imprime) o como **PDF rellenable** (se llena en cualquier lector de PDF).
4. Adaptar el formulario cuando cambie la regulación en minutos, no en horas:
   las preguntas son datos, no código.
5. Tener los formularios **guardados en la cuenta** de cada usuario y
   abrirlos desde cualquier equipo.

## Cómo se mide

- Un usuario sin conocimientos técnicos crea, ajusta y descarga un
  formulario sin ayuda (ver [acceptance-criteria.md](acceptance-criteria.md)).
- Cambiar una pregunta (texto, tipo, opciones, si es obligatoria o
  condicional) toma una ventana y un clic en «Guardar pregunta».
- Las tres salidas (vista previa, HTML y PDF) muestran exactamente el mismo
  formulario.

## Fuera del alcance de esta entrega

- Llenar formularios con datos de clientes dentro de la app, módulo de
  reportes, importación desde PDF externos (OCR), editor de texto JSON/YAML,
  versionado automático con migración de datos, IA generativa dentro del
  producto y automatizaciones externas (n8n).
- Grupos de campos repetibles (accionistas, beneficiarios finales,
  representantes legales), carga de archivos y firma dibujada a mano:
  documentados en el modelo de datos como extensión futura.
- Exportar e importar la plantilla como archivo: está en el alcance, pero
  todavía no está construido (ver «Limitaciones conocidas» en el README).
