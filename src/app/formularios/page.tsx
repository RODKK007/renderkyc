import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Card } from "@/components/ui";
import { cerrarSesion } from "@/lib/auth/acciones";
import { RUTA_LOGIN } from "@/lib/auth/rutas";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis formularios · RenderKYC" };

// Página provisional: el editor de formularios llega en la rama feature/editor.
export default function PaginaFormularios() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold text-texto">Mis formularios</h1>
          {/* La sesión se lee al momento de la petición: va dentro de Suspense. */}
          <Suspense fallback={<p className="text-base text-texto-suave">Cargando…</p>}>
            <UsuarioActual />
          </Suspense>
        </div>
        <form action={cerrarSesion}>
          <Button type="submit" variante="secundario">
            Cerrar sesión
          </Button>
        </form>
      </header>

      <Card titulo="Todavía no tienes formularios">
        <p className="text-base text-texto-suave">
          Aquí aparecerán tus formularios KYC. Muy pronto podrás crear el
          primero a partir de la plantilla base.
        </p>
      </Card>
    </main>
  );
}

async function UsuarioActual() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  // El proxy ya protege esta ruta; esta revisión es una segunda barrera.
  if (!data?.claims) redirect(RUTA_LOGIN);

  return (
    <p className="text-base text-texto-suave">
      Sesión iniciada como <strong className="text-texto">{data.claims.email}</strong>
    </p>
  );
}
