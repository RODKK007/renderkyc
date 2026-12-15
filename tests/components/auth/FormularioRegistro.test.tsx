import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioRegistro } from "@/components/auth/FormularioRegistro";
import type { EstadoFormulario } from "@/lib/auth/estado";

type Accion = (e: EstadoFormulario, f: FormData) => Promise<EstadoFormulario>;

describe("FormularioRegistro", () => {
  it("tiene correo, contraseña y confirmación con etiqueta", () => {
    render(<FormularioRegistro accion={vi.fn()} />);
    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Repite la contraseña")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("enlaza a iniciar sesión", () => {
    render(<FormularioRegistro accion={vi.fn()} />);
    expect(screen.getByRole("link", { name: /iniciar sesión/i })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("envía los tres campos a la acción", async () => {
    const accion = vi.fn<Accion>(async () => ({}));
    render(<FormularioRegistro accion={accion} />);
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "ana.prueba@ejemplo.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "clave-segura-1");
    await userEvent.type(screen.getByLabelText("Repite la contraseña"), "clave-segura-1");
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(accion).toHaveBeenCalled());
    const formData = accion.mock.calls[0][1] as FormData;
    expect(formData.get("correo")).toBe("ana.prueba@ejemplo.com");
    expect(formData.get("contrasena")).toBe("clave-segura-1");
    expect(formData.get("confirmacion")).toBe("clave-segura-1");
  });

  it("muestra el error de la confirmación", async () => {
    const accion = vi.fn(
      async (): Promise<EstadoFormulario> => ({
        errores: { confirmacion: "Las contraseñas no coinciden." },
      }),
    );
    render(<FormularioRegistro accion={accion} />);
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Repite la contraseña")).toHaveAccessibleDescription(
        "Las contraseñas no coinciden.",
      ),
    );
  });

  it("al terminar, reemplaza el formulario por el aviso de revisar el correo", async () => {
    const accion = vi.fn(
      async (): Promise<EstadoFormulario> => ({
        enviado: true,
        valores: { correo: "ana.prueba@ejemplo.com" },
      }),
    );
    render(<FormularioRegistro accion={accion} />);
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "ana.prueba@ejemplo.com",
    );
    expect(screen.queryByLabelText("Contraseña")).not.toBeInTheDocument();
  });

  it("si el correo tiene un problema, lo marca y lleva el foco a ese campo", async () => {
    const accion = vi.fn(
      async (): Promise<EstadoFormulario> => ({
        errores: { correo: "Escribe un correo válido." },
        valores: { correo: "ana@" },
      }),
    );
    render(<FormularioRegistro accion={accion} />);
    const correo = screen.getByLabelText("Correo electrónico");
    await userEvent.type(correo, "ana@");
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => expect(correo).toHaveFocus());
    expect(correo).toHaveAttribute("aria-invalid", "true");
    expect(correo).toHaveAccessibleDescription("Escribe un correo válido.");
    expect(correo).toHaveValue("ana@");
  });

  it("al corregir el correo, el aviso de error se quita", async () => {
    const accion = vi.fn(
      async (): Promise<EstadoFormulario> => ({
        errores: { correo: "Escribe un correo válido." },
        valores: { correo: "ana@" },
      }),
    );
    render(<FormularioRegistro accion={accion} />);
    const correo = screen.getByLabelText("Correo electrónico");
    await userEvent.type(correo, "ana@");
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    await waitFor(() => expect(correo).toHaveAttribute("aria-invalid", "true"));
    await userEvent.type(correo, "ejemplo.com");
    expect(correo).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByText("Escribe un correo válido.")).toBeNull();
  });
});
