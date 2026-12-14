import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioLogin } from "@/components/auth/FormularioLogin";
import { Card } from "@/components/ui";
import { iniciarSesion } from "@/lib/auth/acciones";
import { rutaSegura } from "@/lib/auth/rutas";

export const metadata: Metadata = { title: "Iniciar sesión · RenderKYC" };

const AVISOS: Record<string, string> = {
  confirmacion:
    "El enlace de confirmación no es válido o ya venció. Inicia sesión o vuelve a crear tu cuenta.",
};

export default function PaginaLogin({ searchParams }: PageProps<"/login">) {
  return (
    <Card titulo="Iniciar sesión">
      {/* searchParams se lee al momento de la petición: va dentro de Suspense. */}
      <Suspense fallback={<FormularioLogin accion={iniciarSesion} />}>
        <ContenidoLogin searchParams={searchParams} />
      </Suspense>
    </Card>
  );
}

async function ContenidoLogin({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { siguiente, error } = await searchParams;
  const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  return (
    <FormularioLogin
      accion={iniciarSesion}
      siguiente={rutaSegura(primero(siguiente)) ?? undefined}
      aviso={AVISOS[primero(error) ?? ""]}
    />
  );
}
