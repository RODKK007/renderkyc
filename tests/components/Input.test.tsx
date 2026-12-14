import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Input } from "@/components/ui";

describe("Input", () => {
  it("asocia la etiqueta con el campo", () => {
    render(<Input label="Nombre completo" />);
    expect(screen.getByLabelText("Nombre completo")).toBeInstanceOf(
      HTMLInputElement,
    );
  });

  it("permite escribir en el campo", async () => {
    render(<Input label="Nombre completo" />);
    const campo = screen.getByLabelText("Nombre completo");
    await userEvent.type(campo, "Ana Prueba");
    expect(campo).toHaveValue("Ana Prueba");
  });

  it("no marca error cuando no lo hay", () => {
    render(<Input label="Nombre completo" />);
    expect(screen.getByLabelText("Nombre completo")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("muestra el error, lo enlaza al campo y lo marca como inválido", () => {
    render(<Input label="Nombre completo" error="Este dato es obligatorio" />);
    const campo = screen.getByLabelText("Nombre completo");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Este dato es obligatorio");
  });

  it("combina una descripción propia con el mensaje de error", () => {
    render(
      <>
        <p id="ayuda">Mínimo 8 caracteres.</p>
        <Input label="Contraseña" aria-describedby="ayuda" error="Muy corta" />
      </>,
    );
    expect(screen.getByLabelText("Contraseña")).toHaveAccessibleDescription(
      "Mínimo 8 caracteres. Muy corta",
    );
  });

  it("respeta un id propio si se lo pasan", () => {
    render(<Input label="Correo" id="correo" />);
    expect(screen.getByLabelText("Correo")).toHaveAttribute("id", "correo");
  });
});
