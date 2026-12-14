import type { Metadata } from "next";
import { FormularioRegistro } from "@/components/auth/FormularioRegistro";
import { Card } from "@/components/ui";
import { registrarse } from "@/lib/auth/acciones";

export const metadata: Metadata = { title: "Crear cuenta · RenderKYC" };

export default function PaginaRegistro() {
  return (
    <Card titulo="Crear cuenta">
      <FormularioRegistro accion={registrarse} />
    </Card>
  );
}
