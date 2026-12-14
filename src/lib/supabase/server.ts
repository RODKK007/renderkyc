import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { configSupabase } from "./config";

/**
 * Cliente de Supabase para el servidor (Server Components, Server Actions y
 * Route Handlers). Crear uno nuevo en cada petición; nunca compartirlo.
 */
export async function crearClienteServidor() {
  // Leer las cookies primero: así Next sabe que esto depende de la petición
  // y no intenta ejecutarlo durante el build.
  const almacen = await cookies();
  // io(): avisa a Next que sigue E/S. Supabase usa Date.now() para revisar si
  // el token venció, y sin esto Next lo marca como error al prerenderizar con
  // cookies (partialPrefetching). En peticiones normales se resuelve al instante.
  await io();
  const { url, anonKey } = configSupabase();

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
