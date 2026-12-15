import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AlmacenFormularios } from "@/lib/almacen/formularios";
import { CLAVE_SUBIDA, conSubidaInicial } from "@/lib/almacen/subida-inicial";
import { crearFormularioNatural } from "@/lib/template/default-kyc";
import type { Formulario } from "@/lib/template/schema";

/** Almacén en memoria para simular la cuenta (Supabase) y el navegador. */
function enMemoria(iniciales: Formulario[] = [], fallaAlGuardar = false) {
  const datos = new Map(iniciales.map((f) => [f.id, f]));
  const almacen: AlmacenFormularios = {
    listar: vi.fn(async () => [...datos.values()]),
    obtener: vi.fn(async (id: string) => datos.get(id) ?? null),
    guardar: vi.fn(async (f: Formulario) => {
      if (fallaAlGuardar)
        throw new Error("No se pudieron guardar los cambios.");
      datos.set(f.id, f);
    }),
    eliminar: vi.fn(async (id: string) => void datos.delete(id)),
  };
  return { almacen, datos };
}

let n = 0;
const nuevo = (titulo: string): Formulario => ({
  ...crearFormularioNatural({
    generarId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
    ahora: new Date("2026-12-14T10:00:00Z"),
  }),
  titulo,
});

const usuario = async () => "usuario-a";
beforeEach(() => localStorage.clear());

describe("conSubidaInicial", () => {
  it("si la cuenta está vacía, sube una vez los formularios del navegador", async () => {
    const local = enMemoria([nuevo("Del navegador")]);
    const cuenta = enMemoria();
    const almacen = conSubidaInicial(
      cuenta.almacen,
      local.almacen,
      localStorage,
      usuario,
    );
    expect((await almacen.listar()).map((f) => f.titulo)).toEqual([
      "Del navegador",
    ]);
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBe("hecha:usuario-a");
    // Los del navegador no se borran.
    expect(local.datos.size).toBe(1);
  });

  it("también sube si lo primero que se hace es abrir un formulario", async () => {
    const f = nuevo("Del navegador");
    const cuenta = enMemoria();
    const almacen = conSubidaInicial(
      cuenta.almacen,
      enMemoria([f]).almacen,
      localStorage,
      usuario,
    );
    expect(await almacen.obtener(f.id)).toEqual(f);
  });

  it("si la cuenta ya tiene formularios, no sube nada", async () => {
    const cuenta = enMemoria([nuevo("En la cuenta")]);
    const almacen = conSubidaInicial(
      cuenta.almacen,
      enMemoria([nuevo("Del navegador")]).almacen,
      localStorage,
      usuario,
    );
    expect((await almacen.listar()).map((f) => f.titulo)).toEqual([
      "En la cuenta",
    ]);
    expect(cuenta.almacen.guardar).not.toHaveBeenCalled();
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBe("hecha:usuario-a");
  });

  it("después de la primera vez no vuelve a subir (aunque se borren todos)", async () => {
    localStorage.setItem(CLAVE_SUBIDA, "hecha:usuario-a");
    const cuenta = enMemoria();
    const almacen = conSubidaInicial(
      cuenta.almacen,
      enMemoria([nuevo("Del navegador")]).almacen,
      localStorage,
      usuario,
    );
    expect(await almacen.listar()).toEqual([]);
    expect(cuenta.almacen.guardar).not.toHaveBeenCalled();
  });

  it("si la subida falla, la app sigue y se vuelve a intentar la próxima vez", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const cuenta = enMemoria([], true);
    const almacen = conSubidaInicial(
      cuenta.almacen,
      enMemoria([nuevo("Del navegador")]).almacen,
      localStorage,
      usuario,
    );
    expect(await almacen.listar()).toEqual([]);
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBe("subiendo:usuario-a");
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("guardar y eliminar van directo a la cuenta", async () => {
    const cuenta = enMemoria();
    const almacen = conSubidaInicial(
      cuenta.almacen,
      enMemoria().almacen,
      localStorage,
      usuario,
    );
    const f = nuevo("Nuevo");
    await almacen.guardar(f);
    expect(cuenta.datos.has(f.id)).toBe(true);
    await almacen.eliminar(f.id);
    expect(cuenta.datos.has(f.id)).toBe(false);
  });
});

describe("conSubidaInicial: casos difíciles", () => {
  it("si la subida se corta a la mitad, la próxima vez sube los que faltaron", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const [a, b, c] = [nuevo("A"), nuevo("B"), nuevo("C")];
    const local = enMemoria([a, b, c]);
    const cuenta = enMemoria();
    let guardados = 0;
    const guardarReal = cuenta.almacen.guardar;
    cuenta.almacen.guardar = vi.fn(async (f: Formulario) => {
      if (++guardados === 2) throw new Error("sin conexión");
      return guardarReal(f);
    });
    await conSubidaInicial(
      cuenta.almacen,
      local.almacen,
      localStorage,
      usuario,
    ).listar();
    expect(cuenta.datos.size).toBe(2);
    // Siguiente visita: la cuenta ya no está vacía, pero falta B.
    const otraVez = conSubidaInicial(
      cuenta.almacen,
      local.almacen,
      localStorage,
      usuario,
    );
    expect((await otraVez.listar()).map((f) => f.titulo).sort()).toEqual([
      "A",
      "B",
      "C",
    ]);
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBe("hecha:usuario-a");
    error.mockRestore();
  });

  it("en un navegador compartido, los formularios van solo a la primera cuenta", async () => {
    localStorage.setItem(CLAVE_SUBIDA, "hecha:usuario-a");
    const cuentaB = enMemoria();
    const almacen = conSubidaInicial(
      cuentaB.almacen,
      enMemoria([nuevo("De A")]).almacen,
      localStorage,
      async () => "usuario-b",
    );
    expect(await almacen.listar()).toEqual([]);
    expect(cuentaB.almacen.guardar).not.toHaveBeenCalled();
  });

  it("sin sesión no intenta subir nada", async () => {
    const cuenta = enMemoria();
    await conSubidaInicial(
      cuenta.almacen,
      enMemoria([nuevo("A")]).almacen,
      localStorage,
      async () => null,
    ).listar();
    expect(cuenta.almacen.guardar).not.toHaveBeenCalled();
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBeNull();
  });

  it("un formulario con un identificador viejo (no UUID) se sube con uno nuevo", async () => {
    const viejo = { ...nuevo("Viejo"), id: "f1" };
    const cuenta = enMemoria();
    const lista = await conSubidaInicial(
      cuenta.almacen,
      enMemoria([viejo]).almacen,
      localStorage,
      usuario,
    ).listar();
    expect(lista).toHaveLength(1);
    expect(lista[0].titulo).toBe("Viejo");
    expect(lista[0].id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4/);
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBe("hecha:usuario-a");
  });
});
