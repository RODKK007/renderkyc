import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decidirRedireccion } from "@/lib/auth/rutas";
import { configSupabase } from "./config";

/**
 * Refresca la sesión de Supabase en cada petición y aplica las reglas de
 * acceso (ver decidirRedireccion). Se llama desde src/proxy.ts.
 */
export async function actualizarSesion(request: NextRequest) {
  const { url, anonKey } = configSupabase();
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGuardar) {
        for (const { name, value } of cookiesParaGuardar) {
          request.cookies.set(name, value);
        }
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of cookiesParaGuardar) {
          respuesta.cookies.set(name, value, options);
        }
      },
    },
  });

  // getClaims() valida el token (no confía solo en la cookie) y lo refresca
  // si venció. No poner código entre createServerClient y esta llamada.
  const { data } = await supabase.auth.getClaims();
  const autenticado = Boolean(data?.claims?.sub);

  const destino = decidirRedireccion(request.nextUrl.pathname, autenticado);
  if (destino) {
    const redireccion = NextResponse.redirect(new URL(destino, request.url));
    // Conservar las cookies de sesión que Supabase haya actualizado.
    for (const cookie of respuesta.cookies.getAll()) {
      redireccion.cookies.set(cookie);
    }
    return redireccion;
  }

  return respuesta;
}
