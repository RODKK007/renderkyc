import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AreaTexto, Casilla, Select } from "@/components/ui";

describe("Select", () => {
  it("tiene etiqueta y muestra el error enlazado al campo", () => {
    render(
      <Select label="Tipo de respuesta" error="Elige un tipo.">
        <option value="a">A</option>
      </Select>,
    );
    const campo = screen.getByLabelText("Tipo de respuesta");
    expect(campo.tagName).toBe("SELECT");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Elige un tipo.");
  });
});

describe("AreaTexto", () => {
  it("tiene etiqueta, ayuda y error enlazados", () => {
    render(<AreaTexto label="Opciones" ayuda="Una por línea." error="Faltan opciones." />);
    const campo = screen.getByLabelText("Opciones");
    expect(campo.tagName).toBe("TEXTAREA");
    expect(campo).toHaveAccessibleDescription("Una por línea. Faltan opciones.");
  });
});

describe("Casilla", () => {
  it("se marca con el teclado y su etiqueta", async () => {
    render(<Casilla label="Respuesta obligatoria" />);
    const casilla = screen.getByRole("checkbox", { name: "Respuesta obligatoria" });
    casilla.focus();
    await userEvent.keyboard(" ");
    expect(casilla).toBeChecked();
  });
});
