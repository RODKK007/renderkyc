import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioLogin } from "@/components/auth/FormularioLogin";
import { TarjetaAcceso } from "@/components/auth/TarjetaAcceso";
import { iniciarSesion } from "@/lib/auth/acciones";
import { rutaSegura } from "@/lib/auth/rutas";

export const metadata: Metadata = { title: "Iniciar sesión · RenderKYC" };

const AVISOS: Record<string, string> = {
  confirmacion:
    "No pudimos completar la confirmación desde este enlace. Si ya lo abriste antes " +
    "o lo abriste en otro dispositivo, tu cuenta puede estar confirmada: intenta " +
    "iniciar sesión. Si no funciona, crea tu cuenta de nuevo.",
};

export default function PaginaLogin({ searchParams }: PageProps<"/login">) {
  return (
    <TarjetaAcceso titulo="Iniciar sesión" subtitulo="Ingresa con tu correo y contraseña">
      {/* searchParams se lee al momento de la petición: va dentro de Suspense. */}
      <Suspense fallback={<FormularioLogin accion={iniciarSesion} />}>
        <ContenidoLogin searchParams={searchParams} />
      </Suspense>
    </TarjetaAcceso>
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
