import { useId, type ReactNode } from "react";

/** Tarjeta de las pantallas de acceso: título y subtítulo centrados. */
export function TarjetaAcceso({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={`${id}-t`}
      aria-describedby={subtitulo ? `${id}-s` : undefined}
      className="w-full rounded-2xl border border-borde-medio bg-superficie p-6 shadow-sm sm:p-10"
    >
      <div className="mb-6 flex flex-col gap-1 text-center">
        <h2 id={`${id}-t`} className="text-2xl font-semibold tracking-tight text-texto">
          {titulo}
        </h2>
        {subtitulo && (
          <p id={`${id}-s`} className="text-base text-texto-suave">
            {subtitulo}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
