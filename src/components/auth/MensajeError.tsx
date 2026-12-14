/** Mensaje de error general de un formulario; los lectores de pantalla lo anuncian. */
export function MensajeError({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border-2 border-peligro bg-peligro-claro px-4 py-3 text-base font-medium text-peligro"
    >
      {texto}
    </p>
  );
}
