import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DialogoConfirmar } from "@/components/ui";

function abrir(extra: Partial<Parameters<typeof DialogoConfirmar>[0]> = {}) {
  const alConfirmar = vi.fn();
  const alCancelar = vi.fn();
  render(
    <DialogoConfirmar
      abierto
      titulo="¿Eliminar la sección «Datos»?"
      textoConfirmar="Eliminar sección"
      alConfirmar={alConfirmar}
      alCancelar={alCancelar}
      {...extra}
    >
      <p>También se eliminará su pregunta.</p>
    </DialogoConfirmar>,
  );
  return { alConfirmar, alCancelar };
}

describe("DialogoConfirmar", () => {
  it("es una ventana de advertencia con título y descripción", () => {
    abrir();
    const ventana = screen.getByRole("alertdialog", { name: "¿Eliminar la sección «Datos»?" });
    expect(ventana).toHaveAccessibleDescription("También se eliminará su pregunta.");
  });

  it("empieza con el foco en Cancelar, la opción segura", () => {
    abrir();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("confirma con el botón de la acción", async () => {
    const { alConfirmar, alCancelar } = abrir();
    await userEvent.click(screen.getByRole("button", { name: "Eliminar sección" }));
    expect(alConfirmar).toHaveBeenCalledOnce();
    expect(alCancelar).not.toHaveBeenCalled();
  });

  it("Cancelar, la X y Escape cierran sin hacer nada", async () => {
    const { alConfirmar, alCancelar } = abrir();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    await userEvent.keyboard("{Escape}");
    expect(alCancelar).toHaveBeenCalledTimes(3);
    expect(alConfirmar).not.toHaveBeenCalled();
  });

  it("mientras trabaja desactiva los botones y muestra el texto de espera", () => {
    abrir({ ocupado: true, textoOcupado: "Eliminando…" });
    expect(screen.getByRole("button", { name: "Eliminando…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });

  it("no se muestra cerrada", () => {
    abrir({ abierto: false });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
