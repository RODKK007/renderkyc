import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { RUTA_INICIO, RUTA_LOGIN } from "@/lib/auth/rutas";
import { crearClienteServidor } from "@/lib/supabase/server";

/**
 * Destino del enlace del correo de confirmación de cuenta.
 * Acepta los dos formatos de Supabase: ?code= (por defecto) o
 * ?token_hash=&type= (si se personaliza la plantilla del correo).
 */
export async function GET(request: NextRequest) {
  const parametros = request.nextUrl.searchParams;
  const code = parametros.get("code");
  const tokenHash = parametros.get("token_hash");
  const type = parametros.get("type") as EmailOtpType | null;

  let confirmado = false;
  if (code) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    confirmado = !error;
  } else if (tokenHash && type) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    confirmado = !error;
  }

  const destino = confirmado ? RUTA_INICIO : `${RUTA_LOGIN}?error=confirmacion`;
  return NextResponse.redirect(new URL(destino, request.url));
}
