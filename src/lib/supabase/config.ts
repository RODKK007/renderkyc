/**
 * Lee la URL y la anon key de Supabase. Next reemplaza estas variables
 * NEXT_PUBLIC_* al compilar, por eso se leen una por una (no con un objeto).
 */
export function configSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Falta configurar Supabase: copia .env.example como .env.local y completa " +
        "NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return { url, anonKey };
}
