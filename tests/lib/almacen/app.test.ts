import { beforeEach, describe, expect, it, vi } from "vitest";

const desde = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  crearClienteNavegador: vi.fn(() => ({
    from: desde,
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "usuario-1" } } }, error: null }),
    },
  })),
}));

import { almacenApp } from "@/lib/almacen/app";
import { CLAVE_SUBIDA } from "@/lib/almacen/subida-inicial";

beforeEach(() => localStorage.clear());

describe("almacenApp", () => {
  it("es el mismo almacén en toda la app", () => {
    expect(almacenApp()).toBe(almacenApp());
  });

  it("lee la tabla de formularios de Supabase y marca la subida para el usuario con sesión", async () => {
    desde.mockReturnValue({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    });
    expect(await almacenApp().listar()).toEqual([]);
    expect(desde).toHaveBeenCalledWith("formularios");
    expect(localStorage.getItem(CLAVE_SUBIDA)).toBe("hecha:usuario-1");
  });
});
