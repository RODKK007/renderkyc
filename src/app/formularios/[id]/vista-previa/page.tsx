import type { Metadata } from "next";
import { Suspense } from "react";
import { VistaPreviaFormulario } from "@/components/formularios/VistaPreviaFormulario";

export const metadata: Metadata = { title: "Vista previa · RenderKYC" };

interface Props {
  params: Promise<{ id: string }>;
}

// El id llega con la petición: se lee dentro de Suspense (cacheComponents).
export default function PaginaVistaPrevia({ params }: Props) {
  return (
    <main className="flex-1 bg-fondo-vista">
      <div className="mx-auto flex w-full max-w-4xl flex-col px-6 py-10">
        <Suspense fallback={<p className="text-base text-texto-suave">Cargando formulario…</p>}>
          <Contenido params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Contenido({ params }: Props) {
  const { id } = await params;
  return <VistaPreviaFormulario id={id} />;
}
