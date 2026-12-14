"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import type { EstadoFormulario } from "@/lib/auth/estado";
import { MensajeError } from "./MensajeError";

type Accion = (
  estado: EstadoFormulario,
  formData: FormData,
) => Promise<EstadoFormulario>;

interface Props {
  accion: Accion;
  /** Ruta a la que volver después de entrar (viene de ?siguiente=). */
  siguiente?: string;
  /** Aviso que se muestra al abrir la página (por ejemplo, enlace vencido). */
  aviso?: string;
}

const ESTADO_INICIAL: EstadoFormulario = {};

export function FormularioLogin({ accion, siguiente, aviso }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, ESTADO_INICIAL);
  const mensaje = estado === ESTADO_INICIAL ? aviso : estado.mensaje;

  return (
    <form action={enviar} noValidate className="flex flex-col gap-5">
      <MensajeError texto={mensaje} />
      {siguiente && <input type="hidden" name="siguiente" value={siguiente} />}
      <Input
        label="Correo electrónico"
        name="correo"
        type="email"
        autoComplete="email"
        defaultValue={estado.valores?.correo}
        error={estado.errores?.correo}
      />
      <Input
        label="Contraseña"
        name="contrasena"
        type="password"
        autoComplete="current-password"
        error={estado.errores?.contrasena}
      />
      <Button type="submit" disabled={enviando}>
        {enviando ? "Entrando…" : "Iniciar sesión"}
      </Button>
      <p className="text-center text-base text-texto-suave">
        ¿No tienes cuenta?{" "}
        <Link
          href="/registro"
          className="font-semibold text-texto underline underline-offset-2 hover:text-primario-hover"
        >
          Crear cuenta
        </Link>
      </p>
    </form>
  );
}
