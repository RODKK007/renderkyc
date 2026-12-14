import { Button, Card, Input } from "@/components/ui";

// Página de inicio provisional: muestra los componentes base para revisarlos
// en el navegador. Se reemplaza en la rama de login.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-texto">RenderKYC</h1>
        <p className="text-lg text-texto-suave">
          Formularios de debida diligencia, sin escribir código.
        </p>
      </header>

      <Card titulo="Componentes base">
        <div className="flex flex-col gap-5">
          <Input label="Nombre del formulario" placeholder="Ej. KYC persona natural" />
          <Input
            label="Campo con error"
            defaultValue=""
            error="Este dato es obligatorio"
          />
          <div className="flex flex-wrap gap-3">
            <Button>Guardar</Button>
            <Button variante="secundario">Vista previa</Button>
            <Button variante="peligro">Eliminar sección</Button>
            <Button disabled>No disponible</Button>
          </div>
        </div>
      </Card>
    </main>
  );
}
