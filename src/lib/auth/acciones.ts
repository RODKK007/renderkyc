"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { EstadoFormulario } from "./estado";
import { errorDeCorreoAlRegistrar, traducirErrorAuth } from "./mensajes";
import { RUTA_INICIO, RUTA_LOGIN, rutaSegura } from "./rutas";
import { erroresPorCampo, esquemaLogin, esquemaRegistro } from "./validacion";

function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor : "";
}

/**
 * URL base del sitio (ej. https://renderkyc.vercel.app) para armar enlaces.
 * Usa NEXT_PUBLIC_SITE_URL si está definida: los encabezados de la petición
 * los controla el cliente y no son confiables.
 */
async function origenDeLaPeticion(): Promise<string> {
  const sitio = process.env.NEXT_PUBLIC_SITE_URL;
  if (sitio) return sitio.replace(/\/+$/, "");
  const h = await headers();
  const origen = h.get("origin");
  if (origen) return origen;
  const protocolo = h.get("x-forwarded-proto") ?? "https";
  return `${protocolo}://${h.get("host")}`;
}

export async function iniciarSesion(
  _estadoAnterior: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const correo = texto(formData, "correo");
  const resultado = esquemaLogin.safeParse({
    correo,
    contrasena: texto(formData, "contrasena"),
  });
  if (!resultado.success) {
    return { errores: erroresPorCampo(resultado.error), valores: { correo } };
  }

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: resultado.data.correo,
    password: resultado.data.contrasena,
  });
  if (error) {
    return { mensaje: traducirErrorAuth(error), valores: { correo } };
  }

  redirect(rutaSegura(texto(formData, "siguiente")) ?? RUTA_INICIO);
}

export async function registrarse(
  _estadoAnterior: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const correo = texto(formData, "correo");
  const resultado = esquemaRegistro.safeParse({
    correo,
    contrasena: texto(formData, "contrasena"),
    confirmacion: texto(formData, "confirmacion"),
  });
  if (!resultado.success) {
    return { errores: erroresPorCampo(resultado.error), valores: { correo } };
  }

  const origen = await origenDeLaPeticion();
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email: resultado.data.correo,
    password: resultado.data.contrasena,
    options: { emailRedirectTo: `${origen}/auth/confirm` },
  });
  if (error) {
    // Los problemas del correo se muestran en su campo, que es el que hay que cambiar.
    const delCorreo = errorDeCorreoAlRegistrar(error);
    return delCorreo
      ? { errores: { correo: delCorreo }, valores: { correo } }
      : { mensaje: traducirErrorAuth(error), valores: { correo } };
  }
  // Si el correo ya tiene cuenta, Supabase no da error ni envía correo:
  // devuelve un usuario sin identidades.
  if (data?.user?.identities?.length === 0) {
    return {
      errores: { correo: errorDeCorreoAlRegistrar({ code: "user_already_exists" })! },
      valores: { correo },
    };
  }
  // Si el proyecto de Supabase no pide confirmar el correo, la cuenta ya
  // quedó con la sesión abierta y no se envía ningún correo: se entra directo.
  if (data?.session) redirect(RUTA_INICIO);

  return { enviado: true, valores: { correo: resultado.data.correo } };
}

export async function cerrarSesion(): Promise<void> {
  const supabase = await crearClienteServidor();
  // "local" borra la sesión de este navegador antes de llamar a la red: se
  // puede salir aunque Supabase no responda.
  await supabase.auth.signOut({ scope: "local" });
  redirect(RUTA_LOGIN);
}
