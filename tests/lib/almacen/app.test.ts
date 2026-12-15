import { describe, expect, it, vi } from "vitest";

const desde = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  crearClienteNavegador: vi.fn(() => ({ from: desde })),
}));

import { almacenApp } from "@/lib/almacen/app";
import { CLAVE_SUBIDA } from "@/lib/almacen/subida-inicial";

describe("almacenApp", () => {
  it("es el mismo almacén en toda la app", () => {
    expect(almacenApp()).toBe(almacenApp());
  });

  it("guarda en la tabla de formularios de Supabase", async () => {
    localStorage.setItem(CLAVE_SUBIDA, "1");
    desde.mockReturnValue({
      select: () => ({ order: async () => ({ data: [], error: null }) }),
    });
    expect(await almacenApp().listar()).toEqual([]);
    expect(desde).toHaveBeenCalledWith("formularios");
  });
});
