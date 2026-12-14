import type { Metadata } from "next";
import { FormularioRegistro } from "@/components/auth/FormularioRegistro";
import { TarjetaAcceso } from "@/components/auth/TarjetaAcceso";
import { registrarse } from "@/lib/auth/acciones";

export const metadata: Metadata = { title: "Crear cuenta · RenderKYC" };

export default function PaginaRegistro() {
  return (
    <TarjetaAcceso titulo="Crear cuenta" subtitulo="Regístrate con tu correo de trabajo">
      <FormularioRegistro accion={registrarse} />
    </TarjetaAcceso>
  );
}
