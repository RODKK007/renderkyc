import { afterEach, describe, expect, it, vi } from "vitest";
import { descargarArchivo } from "@/lib/export/descarga";

afterEach(() => vi.restoreAllMocks());

describe("descargarArchivo", () => {
  it("descarga el contenido con el nombre dado y libera la URL", () => {
    const crear = vi.fn(() => "blob:prueba");
    const liberar = vi.fn();
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: liberar });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("a.html");
      expect(this.href).toBe("blob:prueba");
    });
    descargarArchivo("a.html", "<p>x</p>", "text/html;charset=utf-8");
    expect(clic).toHaveBeenCalledOnce();
    expect((crear.mock.calls[0] as unknown[])[0]).toBeInstanceOf(Blob);
    expect(liberar).toHaveBeenCalledWith("blob:prueba");
    expect(document.querySelector("a[download]")).toBeNull();
  });
});
