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
  // Encabezados que Supabase pide al renovar la sesión (Cache-Control: no-store,
  // etc.): sin ellos un CDN podría guardar la respuesta y entregar la sesión
  // de un usuario a otro.
  let encabezadosSesion: Record<string, string> = {};

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGuardar, encabezados) {
        for (const { name, value } of cookiesParaGuardar) {
          request.cookies.set(name, value);
        }
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of cookiesParaGuardar) {
          respuesta.cookies.set(name, value, options);
        }
        encabezadosSesion = { ...encabezadosSesion, ...encabezados };
        for (const [nombre, valor] of Object.entries(encabezadosSesion)) {
          respuesta.headers.set(nombre, valor);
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
    for (const [nombre, valor] of Object.entries(encabezadosSesion)) {
      redireccion.headers.set(nombre, valor);
    }
    return redireccion;
  }

  return respuesta;
}
