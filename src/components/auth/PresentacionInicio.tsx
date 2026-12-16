const PASOS = [
  { titulo: "Arma tu formulario", texto: "Agrega secciones y preguntas de forma visual, sin código." },
  { titulo: "Revisa en vivo", texto: "La vista previa se actualiza mientras editas." },
  { titulo: "Exporta", texto: "Descárgalo como PDF rellenable o como HTML editable." },
];

/** Presentación de la app en la pantalla de inicio (junto al acceso). */
export function PresentacionInicio() {
  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <h1 className="text-4xl leading-tight font-bold tracking-tight text-texto sm:text-5xl">
          Crea formularios KYC sin escribir código
        </h1>
        <p className="max-w-xl text-lg text-texto-suave">
          RenderKYC ayuda a equipos de cumplimiento y finanzas a armar, mantener y exportar
          formularios de debida diligencia para clientes persona natural y persona jurídica, sin
          depender de un desarrollador cada vez que cambia un requisito.
        </p>
      </div>
      <ol aria-label="Cómo funciona" className="flex flex-col gap-6">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="flex gap-4">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primario text-base font-semibold text-white"
            >
              {i + 1}
            </span>
            <div className="flex flex-col">
              <h2 className="text-lg font-semibold text-texto">{p.titulo}</h2>
              <p className="text-base text-texto-suave">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="max-w-2xl text-sm text-texto-suave">
        Hecho para administradoras de inversión que operan bajo el marco de la Superintendencia del
        Mercado de Valores de Panamá.
      </p>
    </section>
  );
}
