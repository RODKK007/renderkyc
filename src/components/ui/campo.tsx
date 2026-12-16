import type { ReactNode } from "react";

/** Estilo común de los campos (input, select, textarea): 16px, 44px de alto. */
export function clasesCampo(conError: boolean) {
  return (
    "min-h-11 rounded-lg border bg-superficie px-3.5 py-2 text-base text-texto " +
    "placeholder:text-texto-suave transition-colors " +
    "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-foco " +
    (conError ? "border-peligro" : "border-borde hover:border-texto-suave")
  );
}

/** Ids de ayuda y error de un campo, unidos para aria-describedby. */
export function descripcionCampo(
  idCampo: string,
  { propia, ayuda, error }: { propia?: string; ayuda?: ReactNode; error?: string },
) {
  const idAyuda = `${idCampo}-ayuda`;
  const idError = `${idCampo}-error`;
  const describedBy =
    [propia, ayuda ? idAyuda : undefined, error ? idError : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  return { idAyuda, idError, describedBy };
}

export function AyudaYError({
  idAyuda,
  idError,
  ayuda,
  error,
}: {
  idAyuda: string;
  idError: string;
  ayuda?: ReactNode;
  error?: string;
}) {
  return (
    <>
      {ayuda && (
        <p id={idAyuda} className="text-sm text-texto-suave">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="text-sm font-medium text-peligro">
          {error}
        </p>
      )}
    </>
  );
}
