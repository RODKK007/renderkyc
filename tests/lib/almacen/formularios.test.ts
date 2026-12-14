import { beforeEach, describe, expect, it } from "vitest";
import { CLAVE_ALMACEN, crearAlmacenNavegador } from "@/lib/almacen/formularios";
import { crearFormularioJuridica, crearFormularioNatural } from "@/lib/template/default-kyc";

beforeEach(() => localStorage.clear());

describe("almacén del navegador", () => {
  it("guarda, obtiene y lista formularios", async () => {
    const almacen = crearAlmacenNavegador();
    const f = crearFormularioNatural();
    await almacen.guardar(f);
    expect(await almacen.obtener(f.id)).toEqual(f);
    expect(await almacen.listar()).toEqual([f]);
  });

  it("lista del más reciente al más antiguo", async () => {
    const almacen = crearAlmacenNavegador();
    const viejo = crearFormularioNatural({ ahora: new Date("2026-12-01T00:00:00Z") });
    const nuevo = crearFormularioJuridica({ ahora: new Date("2026-12-10T00:00:00Z") });
    await almacen.guardar(viejo);
    await almacen.guardar(nuevo);
    expect((await almacen.listar()).map((f) => f.id)).toEqual([nuevo.id, viejo.id]);
  });

  it("reemplaza un formulario guardado con el mismo id", async () => {
    const almacen = crearAlmacenNavegador();
    const f = crearFormularioNatural();
    await almacen.guardar(f);
    await almacen.guardar({ ...f, titulo: "KYC 2027" });
    expect(await almacen.listar()).toHaveLength(1);
    expect((await almacen.obtener(f.id))?.titulo).toBe("KYC 2027");
  });

  it("elimina un formulario", async () => {
    const almacen = crearAlmacenNavegador();
    const f = crearFormularioNatural();
    await almacen.guardar(f);
    await almacen.eliminar(f.id);
    expect(await almacen.obtener(f.id)).toBeNull();
  });

  it("no guarda un formulario inválido", async () => {
    const almacen = crearAlmacenNavegador();
    const f = { ...crearFormularioNatural(), titulo: "" };
    await expect(almacen.guardar(f)).rejects.toThrow("no se guardó");
    expect(await almacen.listar()).toEqual([]);
  });

  it("ignora datos dañados sin romper la aplicación", async () => {
    localStorage.setItem(CLAVE_ALMACEN, "{no es válido");
    const almacen = crearAlmacenNavegador();
    expect(await almacen.listar()).toEqual([]);

    const bueno = crearFormularioNatural();
    localStorage.setItem(
      CLAVE_ALMACEN,
      JSON.stringify({ [bueno.id]: bueno, malo: { id: "malo", titulo: 3 } }),
    );
    expect(await almacen.listar()).toEqual([bueno]);
    expect(await almacen.obtener("malo")).toBeNull();
  });

  it("al guardar o eliminar no borra los formularios que no pudo leer", async () => {
    const otraVersion = { id: "viejo", titulo: 3 };
    localStorage.setItem(CLAVE_ALMACEN, JSON.stringify({ viejo: otraVersion }));
    const almacen = crearAlmacenNavegador();
    const f = crearFormularioNatural();
    await almacen.guardar(f);
    await almacen.eliminar("no-existe");
    const crudo = JSON.parse(localStorage.getItem(CLAVE_ALMACEN)!);
    expect(crudo.viejo).toEqual(otraVersion);
    expect(crudo[f.id]).toBeDefined();
  });
});
