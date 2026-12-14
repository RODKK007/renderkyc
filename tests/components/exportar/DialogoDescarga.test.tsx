import { render, screen, within } from "@testing-library/react";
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
    const dialogo = screen.getByRole("dialog", { name: "Descargar formulario" });
    expect(within(dialogo).getByText("Plantilla: KYC persona jurídica")).toBeInTheDocument();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Descargar archivo HTML" }));
    expect(descargarArchivo).toHaveBeenCalledWith(
      "kyc-persona-juridica.html",
      expect.stringContaining("<!DOCTYPE html>"),
      "text/html;charset=utf-8",
    );
  });

  it("el PDF aparece como próximamente, sin botón para descargarlo aún", () => {
    render(<DialogoDescarga abierto formulario={crearFormularioJuridica()} alCerrar={() => {}} />);
    const pdf = screen.getByRole("listitem", { name: "PDF rellenable" });
    expect(within(pdf).getByText("Próximamente")).toBeInTheDocument();
    expect(within(pdf).queryByRole("button")).toBeNull();
  });
});
