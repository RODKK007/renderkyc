import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { crearAlmacenSupabase } from "@/lib/almacen/supabase";
import { crearFormularioNatural } from "@/lib/template/default-kyc";
import type { Formulario } from "@/lib/template/schema";

type Fila = Record<string, unknown>;

/**
 * Cliente falso de Supabase: guarda filas en memoria y entiende solo las
 * consultas que usa el almacén. `falla` simula un error de la base de datos.
 */
function clienteFalso(filas: Fila[] = [], falla = false) {
  const consultas: string[] = [];
  const resultado = (data: unknown) =>
    falla
      ? { data: null, error: { message: "sin conexión" } }
      : { data, error: null };
  const cliente = {
    from(tabla: string) {
      consultas.push(`from:${tabla}`);
      let filtro: ((f: Fila) => boolean) | undefined;
      let orden: string | undefined;
      const consulta = {
        select(columnas: string) {
          consultas.push(`select:${columnas}`);
          return consulta;
        },
        order(columna: string, { ascending }: { ascending: boolean }) {
          orden = `${columna}:${ascending}`;
          return consulta;
        },
        eq(columna: string, valor: unknown) {
          filtro = (f) => f[columna] === valor;
          return consulta;
        },
        async maybeSingle() {
          return resultado(filas.find((f) => !filtro || filtro(f)) ?? null);
        },
        then(resolver: (r: unknown) => void) {
          let lista = filas.filter((f) => !filtro || filtro(f));
          if (orden === "actualizado_en:false") {
            lista = [...lista].sort((a, b) =>
              String(b.actualizado_en).localeCompare(String(a.actualizado_en)),
            );
          }
          resolver(resultado(lista));
        },
        async upsert(fila: Fila) {
          if (!falla) {
            const i = filas.findIndex((f) => f.id === fila.id);
            if (i >= 0) filas[i] = { ...filas[i], ...fila };
            else filas.push(fila);
          }
          return resultado(null);
        },
        delete() {
          return {
            eq: async (columna: string, valor: unknown) => {
              if (!falla) {
                const i = filas.findIndex((f) => f[columna] === valor);
                if (i >= 0) filas.splice(i, 1);
              }
              return resultado(null);
            },
          };
        },
      };
      return consulta;
    },
  };
  return { cliente: cliente as unknown as SupabaseClient, filas, consultas };
}

let n = 0;
const nuevoId = () =>
  `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
function formulario(titulo: string, actualizadoEn: string): Formulario {
  return {
    ...crearFormularioNatural({
      generarId: nuevoId,
      ahora: new Date("2026-12-14T10:00:00Z"),
    }),
    titulo,
    actualizadoEn,
  };
}

describe("crearAlmacenSupabase", () => {
  it("guarda el formulario completo y lo vuelve a leer igual", async () => {
    const { cliente, filas } = clienteFalso();
    const almacen = crearAlmacenSupabase(cliente);
    const f = formulario("KYC de prueba", "2026-12-14T11:00:00.000Z");
    await almacen.guardar(f);
    expect(filas[0]).toMatchObject({
      id: f.id,
      titulo: "KYC de prueba",
      tipo_persona: "natural",
      creado_en: f.creadoEn,
      actualizado_en: f.actualizadoEn,
    });
    expect(await almacen.obtener(f.id)).toEqual(f);
  });

  it("no manda el dueño: lo pone la base de datos (auth.uid())", async () => {
    const { cliente, filas } = clienteFalso();
    await crearAlmacenSupabase(cliente).guardar(
      formulario("A", "2026-12-14T11:00:00.000Z"),
    );
    expect(filas[0]).not.toHaveProperty("usuario_id");
  });

  it("guardar de nuevo actualiza el mismo formulario", async () => {
    const { cliente, filas } = clienteFalso();
    const almacen = crearAlmacenSupabase(cliente);
    const f = formulario("Antes", "2026-12-14T11:00:00.000Z");
    await almacen.guardar(f);
    await almacen.guardar({ ...f, titulo: "Después" });
    expect(filas).toHaveLength(1);
    expect((await almacen.obtener(f.id))?.titulo).toBe("Después");
  });

  it("lista del más reciente al más antiguo e ignora los que no cumplen las reglas", async () => {
    const viejo = formulario("Viejo", "2026-12-10T10:00:00.000Z");
    const nuevo = formulario("Nuevo", "2026-12-14T10:00:00.000Z");
    const { cliente } = clienteFalso([
      { id: viejo.id, actualizado_en: viejo.actualizadoEn, contenido: viejo },
      {
        id: "x",
        actualizado_en: "2026-12-12T10:00:00.000Z",
        contenido: { titulo: "roto" },
      },
      { id: nuevo.id, actualizado_en: nuevo.actualizadoEn, contenido: nuevo },
    ]);
    const lista = await crearAlmacenSupabase(cliente).listar();
    expect(lista.map((f) => f.titulo)).toEqual(["Nuevo", "Viejo"]);
  });

  it("un id que no existe o no tiene forma de id devuelve null", async () => {
    const { cliente, consultas } = clienteFalso();
    const almacen = crearAlmacenSupabase(cliente);
    expect(await almacen.obtener(nuevoId())).toBeNull();
    const antes = consultas.length;
    expect(await almacen.obtener("no-es-un-id")).toBeNull();
    expect(consultas.length).toBe(antes);
  });

  it("elimina un formulario", async () => {
    const { cliente, filas } = clienteFalso();
    const almacen = crearAlmacenSupabase(cliente);
    const f = formulario("A", "2026-12-14T11:00:00.000Z");
    await almacen.guardar(f);
    await almacen.eliminar(f.id);
    expect(filas).toHaveLength(0);
  });

  it("no guarda un formulario incompleto", async () => {
    const { cliente, filas } = clienteFalso();
    await expect(
      crearAlmacenSupabase(cliente).guardar({
        ...formulario("A", "2026-12-14T11:00:00.000Z"),
        titulo: " ",
      }),
    ).rejects.toThrow("El formulario tiene datos incompletos y no se guardó.");
    expect(filas).toHaveLength(0);
  });

  it("si la base de datos falla, avisa con un mensaje simple", async () => {
    const { cliente } = clienteFalso([], true);
    const almacen = crearAlmacenSupabase(cliente);
    const f = formulario("A", "2026-12-14T11:00:00.000Z");
    await expect(almacen.listar()).rejects.toThrow(
      "No se pudieron cargar los formularios.",
    );
    await expect(almacen.obtener(f.id)).rejects.toThrow(
      "No se pudo abrir el formulario.",
    );
    await expect(almacen.guardar(f)).rejects.toThrow(
      "No se pudieron guardar los cambios.",
    );
    await expect(almacen.eliminar(f.id)).rejects.toThrow(
      "No se pudo eliminar el formulario.",
    );
  });
});
