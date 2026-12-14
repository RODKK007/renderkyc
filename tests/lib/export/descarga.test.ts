import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { descargarArchivo } from "@/lib/export/descarga";

// jsdom no trae estas funciones: se guardan y se restauran tal cual.
const originales = { crear: URL.createObjectURL, liberar: URL.revokeObjectURL };
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  URL.createObjectURL = originales.crear;
  URL.revokeObjectURL = originales.liberar;
});

describe("descargarArchivo", () => {
  it("descarga el contenido con el nombre dado y libera la URL después", () => {
    const crear = vi.fn(() => "blob:prueba");
    const liberar = vi.fn();
    URL.createObjectURL = crear;
    URL.revokeObjectURL = liberar;
    const clic = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("a.html");
      expect(this.href).toBe("blob:prueba");
    });
    descargarArchivo("a.html", "<p>x</p>", "text/html;charset=utf-8");
    expect(clic).toHaveBeenCalledOnce();
    expect((crear.mock.calls[0] as unknown[])[0]).toBeInstanceOf(Blob);
    expect(document.querySelector("a[download]")).toBeNull();
    // Algunos navegadores leen la URL después del clic: no se libera enseguida.
    expect(liberar).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(liberar).toHaveBeenCalledWith("blob:prueba");
  });
});
