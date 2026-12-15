import type { SupabaseClient } from "@supabase/supabase-js";
import { esquemaFormulario, type Formulario } from "@/lib/template/schema";
import type { AlmacenFormularios } from "./formularios";

/**
 * Almacén sobre la tabla `formularios` de Supabase
 * (supabase/migrations/20261214120000_formularios.sql). Cada fila guarda el
 * formulario completo en `contenido`; las reglas de seguridad (RLS) hacen que
 * cada usuario solo vea y cambie los suyos. El dueño (`usuario_id`) no se
 * manda: lo pone la base de datos con auth.uid().
 */

const TABLA = "formularios";
const FORMA_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Formulario leído de la base, o null si no cumple las reglas actuales. */
function leer(contenido: unknown): Formulario | null {
  const r = esquemaFormulario.safeParse(contenido);
  return r.success ? r.data : null;
}

export function crearAlmacenSupabase(
  cliente: SupabaseClient,
): AlmacenFormularios {
  const tabla = () => cliente.from(TABLA);

  return {
    async listar() {
      const { data, error } = await tabla()
        .select("contenido")
        .order("actualizado_en", { ascending: false });
      if (error) throw new Error("No se pudieron cargar los formularios.");
      return (data ?? [])
        .map((fila: { contenido: unknown }) => leer(fila.contenido))
        .filter((f): f is Formulario => f !== null);
    },

    async obtener(id) {
      // Un id con otra forma (por ejemplo, una dirección escrita a mano) no
      // existe; se evita que la base de datos responda con un error.
      if (!FORMA_ID.test(id)) return null;
      const { data, error } = await tabla()
        .select("contenido")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error("No se pudo abrir el formulario.");
      return data ? leer((data as { contenido: unknown }).contenido) : null;
    },

    async guardar(formulario) {
      const r = esquemaFormulario.safeParse(formulario);
      if (!r.success) {
        throw new Error(
          "El formulario tiene datos incompletos y no se guardó.",
        );
      }
      const f = r.data;
      const { error } = await tabla().upsert({
        id: f.id,
        titulo: f.titulo,
        tipo_persona: f.tipoPersona,
        contenido: f,
        creado_en: f.creadoEn,
        actualizado_en: f.actualizadoEn,
      });
      if (error) throw new Error("No se pudieron guardar los cambios.");
    },

    async eliminar(id) {
      const { error } = await tabla().delete().eq("id", id);
      if (error) throw new Error("No se pudo eliminar el formulario.");
    },
  };
}
