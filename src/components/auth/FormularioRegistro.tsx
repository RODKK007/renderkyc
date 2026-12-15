"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button, Input } from "@/components/ui";
import type { EstadoFormulario } from "@/lib/auth/estado";
import { MensajeError } from "./MensajeError";

type Accion = (
  estado: EstadoFormulario,
  formData: FormData,
) => Promise<EstadoFormulario>;

const enlace =
  "font-semibold text-texto underline underline-offset-2 hover:text-primario-hover";

export function FormularioRegistro({ accion }: { accion: Accion }) {
  const [estado, enviar, enviando] = useActionState(accion, {});
  const refFormulario = useRef<HTMLFormElement>(null);
  // Respuesta cuyo error del correo ya se corrigió escribiendo en el campo.
  const [correoCorregido, setCorreoCorregido] = useState<EstadoFormulario>();
  const errorCorreo =
    correoCorregido === estado ? undefined : estado.errores?.correo;

  // Tras una respuesta con errores, el foco va al primer campo a corregir.
  useEffect(() => {
    if (!estado.errores) return;
    refFormulario.current
      ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
      ?.focus();
  }, [estado]);

  if (estado.enviado) {
    return (
      <div role="status" className="flex flex-col gap-3 text-base text-texto">
        <p className="text-lg font-semibold">Revisa tu correo</p>
        <p>
          Te enviamos un enlace a <strong>{estado.valores?.correo}</strong>. Ábrelo
          para activar tu cuenta y luego inicia sesión.
        </p>
        <p className="text-texto-suave">
          ¿No llegó? Revisa la carpeta de spam o espera unos minutos.
        </p>
        <Link href="/login" className={enlace}>
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form ref={refFormulario} action={enviar} noValidate className="flex flex-col gap-5">
      <MensajeError texto={estado.mensaje} />
      <Input
        label="Correo electrónico"
        name="correo"
        type="email"
        autoComplete="email"
        defaultValue={estado.valores?.correo}
        error={errorCorreo}
        onChange={() => {
          if (estado.errores?.correo) setCorreoCorregido(estado);
        }}
      />
      <Input
        label="Contraseña"
        name="contrasena"
        type="password"
        autoComplete="new-password"
        aria-describedby="ayuda-contrasena"
        error={estado.errores?.contrasena}
      />
      <p id="ayuda-contrasena" className="-mt-3 text-sm text-texto-suave">
        Mínimo 8 caracteres.
      </p>
      <Input
        label="Repite la contraseña"
        name="confirmacion"
        type="password"
        autoComplete="new-password"
        error={estado.errores?.confirmacion}
      />
      <Button type="submit" disabled={enviando}>
        {enviando ? "Creando cuenta…" : "Crear cuenta"}
      </Button>
      <p className="text-center text-base text-texto-suave">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className={enlace}>
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
