import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dialogo, Insignia, Interruptor, OpcionTarjeta } from "@/components/ui";

describe("Interruptor", () => {
  function Prueba({ alCambiar = vi.fn() }: { alCambiar?: (v: boolean) => void }) {
    const [activo, setActivo] = useState(false);
    return (
      <Interruptor
        label="Obligatoria"
        descripcion="El cliente debe completar esta pregunta"
        activo={activo}
        alCambiar={(v) => {
          setActivo(v);
          alCambiar(v);
        }}
      />
    );
  }

  it("es un switch con nombre y descripción, que cambia con clic y teclado", async () => {
    const alCambiar = vi.fn();
    render(<Prueba alCambiar={alCambiar} />);
    const sw = screen.getByRole("switch", { name: "Obligatoria" });
    expect(sw).toHaveAccessibleDescription("El cliente debe completar esta pregunta");
    expect(sw).toHaveAttribute("aria-checked", "false");

    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");

    sw.focus();
    await userEvent.keyboard(" ");
    expect(sw).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard("{Enter}");
    expect(alCambiar).toHaveBeenLastCalledWith(true);
  });
});

describe("Insignia", () => {
  it("muestra su texto", () => {
    render(<Insignia>Persona natural</Insignia>);
    expect(screen.getByText("Persona natural")).toBeInTheDocument();
  });
});

describe("OpcionTarjeta", () => {
  it("es un radio con etiqueta, agrupable por nombre", async () => {
    const alElegir = vi.fn();
    render(
      <div role="radiogroup" aria-label="Tipo">
        <OpcionTarjeta name="tipo" value="a" label="Texto corto" checked onChange={alElegir} />
        <OpcionTarjeta name="tipo" value="b" label="Párrafo" checked={false} onChange={alElegir} />
      </div>,
    );
    expect(screen.getByRole("radio", { name: "Texto corto" })).toBeChecked();
    await userEvent.click(screen.getByText("Párrafo"));
    expect(alElegir).toHaveBeenCalled();
  });
});

describe("Dialogo", () => {
  function Prueba() {
    const [abierto, setAbierto] = useState(false);
    return (
      <>
        <button onClick={() => setAbierto(true)}>Abrir</button>
        <Dialogo
          abierto={abierto}
          titulo="Editar pregunta"
          subtitulo="Sección: PEP"
          alCerrar={() => setAbierto(false)}
        >
          <input aria-label="Dentro" />
        </Dialogo>
      </>
    );
  }

  it("se abre con título, subtítulo y botón de cerrar; devuelve el foco al cerrar", async () => {
    render(<Prueba />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const abrir = screen.getByRole("button", { name: "Abrir" });
    await userEvent.click(abrir);

    const dialogo = screen.getByRole("dialog", { name: "Editar pregunta" });
    expect(dialogo).toHaveAccessibleDescription("Sección: PEP");
    expect(dialogo).toContainElement(document.activeElement as HTMLElement);

    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  it("se cierra con Escape", async () => {
    render(<Prueba />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abrir" })).toHaveFocus();
  });
});
