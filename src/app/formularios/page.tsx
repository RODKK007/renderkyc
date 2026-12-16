import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BarraSuperior, InicialUsuario } from "@/components/BarraSuperior";
import { ListaFormularios } from "@/components/formularios/ListaFormularios";
import { Button } from "@/components/ui";
import { cerrarSesion } from "@/lib/auth/acciones";
import { RUTA_LOGIN } from "@/lib/auth/rutas";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mis formularios · RenderKYC" };

export default function PaginaFormularios() {
  return (
    <>
      <BarraSuperior>
        {/* La sesión se lee al momento de la petición: va dentro de Suspense. */}
        <Suspense fallback={<span className="text-base text-texto-suave">Cargando…</span>}>
          <UsuarioActual />
        </Suspense>
        <form action={cerrarSesion}>
          <Button type="submit" variante="secundario">
            Cerrar sesión
          </Button>
        </form>
      </BarraSuperior>
      <main className="flex flex-1 flex-col bg-fondo-vista">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-10 sm:px-12 lg:py-14">
          <ListaFormularios recorridoInicial />
        </div>
      </main>
    </>
  );
}

async function UsuarioActual() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  // El proxy ya protege esta ruta; esta revisión es una segunda barrera.
  if (!data?.claims) redirect(RUTA_LOGIN);

  return <InicialUsuario correo={String(data.claims.email ?? "")} />;
}
