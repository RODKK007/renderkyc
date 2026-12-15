import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DialogoDescarga } from "@/components/exportar/DialogoDescarga";
import { descargarArchivo } from "@/lib/export/descarga";
import { crearFormularioJuridica } from "@/lib/template/default-kyc";

vi.mock("@/lib/export/descarga", () => ({ descargarArchivo: vi.fn() }));
afterEach(() => vi.clearAllMocks());

describe("DialogoDescarga", () => {
  it("ofrece descargar el HTML con un nombre de archivo simple", async () => {
    const f = crearFormularioJuridica();
    render(<DialogoDescarga abierto formulario={f} alCerrar={() => {}} />);
    const dialogo = screen.getByRole("dialog", {
      name: "Descargar formulario",
    });
    expect(
      within(dialogo).getByText("Plantilla: KYC persona jurídica"),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialogo).getByRole("button", { name: "Descargar archivo HTML" }),
    );
    expect(descargarArchivo).toHaveBeenCalledWith(
      "kyc-persona-juridica.html",
      expect.stringContaining("<!DOCTYPE html>"),
      "text/html;charset=utf-8",
    );
  });

  it("descarga el PDF rellenable", { timeout: 20_000 }, async () => {
    render(
      <DialogoDescarga
        abierto
        formulario={crearFormularioJuridica()}
        alCerrar={() => {}}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Descargar PDF rellenable" }),
    );
    await waitFor(
      () =>
        expect(descargarArchivo).toHaveBeenCalledWith(
          "kyc-persona-juridica.pdf",
          expect.any(Uint8Array),
          "application/pdf",
        ),
      // Generar el PDF puede tardar con la máquina cargada.
      { timeout: 15_000 },
    );
  });

  it(
    "si el PDF no se puede generar, lo dice y deja volver a intentar",
    { timeout: 20_000 },
    async () => {
      const consola = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(descargarArchivo).mockImplementationOnce(() => {
        throw new Error("falla");
      });
      render(
        <DialogoDescarga
          abierto
          formulario={crearFormularioJuridica()}
          alCerrar={() => {}}
        />,
      );
      await userEvent.click(
        screen.getByRole("button", { name: "Descargar PDF rellenable" }),
      );
      expect(
        await screen.findByRole("alert", {}, { timeout: 15_000 }),
      ).toHaveTextContent("No se pudo preparar el PDF");
      expect(
        screen.getByRole("button", { name: "Descargar PDF rellenable" }),
      ).toBeEnabled();
      // Queda rastro para soporte (sin datos del formulario).
      expect(consola).toHaveBeenCalledWith("No se pudo generar el PDF", expect.any(Error));
    },
  );
});

describe("DialogoDescarga: copia de la plantilla", () => {
  it("descarga la plantilla completa para compartirla o guardar una versión", async () => {
    const f = crearFormularioJuridica();
    render(<DialogoDescarga abierto formulario={f} alCerrar={() => {}} />);
    const dialogo = screen.getByRole("dialog", { name: "Descargar formulario" });
    expect(within(dialogo).getByRole("heading", { name: "Copia de la plantilla" })).toBeInTheDocument();
    await userEvent.click(
      within(dialogo).getByRole("button", { name: "Descargar copia de la plantilla" }),
    );
    expect(descargarArchivo).toHaveBeenCalledWith(
      "kyc-persona-juridica.plantilla.json",
      expect.stringContaining(`"tipo": "renderkyc-plantilla"`),
      "application/json",
    );
  });
});
