import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configSupabase } from "./config";

/**
 * Cliente de Supabase para el servidor (Server Components, Server Actions y
 * Route Handlers). Crear uno nuevo en cada petición; nunca compartirlo.
 */
export async function crearClienteServidor() {
  const { url, anonKey } = configSupabase();
  const almacen = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(cookiesParaGuardar) {
        try {
          for (const { name, value, options } of cookiesParaGuardar) {
            almacen.set(name, value, options);
          }
        } catch {
          // Desde un Server Component no se pueden escribir cookies. No pasa
          // nada: el proxy (src/proxy.ts) ya refresca la sesión en cada petición.
        }
      },
    },
  });
}
