import { Button, IconoAyuda } from "@/components/ui";

/** Botón para volver a ver el recorrido de la pantalla. */
export function BotonRecorrido({ onClick }: { onClick: () => void }) {
  return (
    <Button variante="secundario" data-recorrido="recorrido" onClick={onClick}>
      <IconoAyuda />
      Ver recorrido
    </Button>
  );
}
