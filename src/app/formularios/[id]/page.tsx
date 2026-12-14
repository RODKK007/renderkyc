import type { Metadata } from "next";
import { Suspense } from "react";
import { EditorFormulario } from "@/components/editor/EditorFormulario";

export const metadata: Metadata = { title: "Editar formulario · RenderKYC" };

interface Props {
  params: Promise<{ id: string }>;
}

// El id llega con la petición: se lee dentro de Suspense (cacheComponents).
export default function PaginaEditor({ params }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-8">
      <Suspense fallback={<p className="text-base text-texto-suave">Cargando formulario…</p>}>
        <Editor params={params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Props) {
  const { id } = await params;
  return <EditorFormulario id={id} />;
}
