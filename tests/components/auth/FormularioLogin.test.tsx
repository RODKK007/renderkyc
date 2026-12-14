import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioLogin } from "@/components/auth/FormularioLogin";
import type { EstadoFormulario } from "@/lib/auth/estado";

type Accion = (e: EstadoFormulario, f: FormData) => Promise<EstadoFormulario>;

describe("FormularioLogin", () => {
  it("tiene campos de correo y contraseña con etiqueta", () => {
    render(<FormularioLogin accion={vi.fn()} />);
    expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password");
  });

  it("enlaza a la página de crear cuenta", () => {
    render(<FormularioLogin accion={vi.fn()} />);
    expect(screen.getByRole("link", { name: /crear cuenta/i })).toHaveAttribute(
      "href",
      "/registro",
    );
  });

  it("envía los datos y la ruta siguiente a la acción", async () => {
    const accion = vi.fn<Accion>(async () => ({}));
    render(<FormularioLogin accion={accion} siguiente="/formularios/abc" />);
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "ana.prueba@ejemplo.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "clave");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    await waitFor(() => expect(accion).toHaveBeenCalled());
    const formData = accion.mock.calls[0][1] as FormData;
    expect(formData.get("correo")).toBe("ana.prueba@ejemplo.com");
    expect(formData.get("contrasena")).toBe("clave");
    expect(formData.get("siguiente")).toBe("/formularios/abc");
  });

  it("muestra los errores por campo y el mensaje general que devuelve la acción", async () => {
    const accion = vi.fn(
      async (): Promise<EstadoFormulario> => ({
        errores: { correo: "Escribe un correo válido." },
        mensaje: "Correo o contraseña incorrectos.",
        valores: { correo: "ana" },
      }),
    );
    render(<FormularioLogin accion={accion} />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Correo o contraseña incorrectos.",
    );
    expect(screen.getByLabelText("Correo electrónico")).toHaveAccessibleDescription(
      "Escribe un correo válido.",
    );
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("ana");
  });

  it("muestra un aviso inicial si se lo pasan (por ejemplo, enlace vencido)", () => {
    render(<FormularioLogin accion={vi.fn()} aviso="El enlace no es válido o ya venció." />);
    expect(screen.getByRole("alert")).toHaveTextContent("El enlace no es válido o ya venció.");
  });

  it("deshabilita el botón mientras espera la respuesta", async () => {
    let responder: (e: EstadoFormulario) => void = () => {};
    const accion = vi.fn(
      () => new Promise<EstadoFormulario>((r) => (responder = r)),
    );
    render(<FormularioLogin accion={accion} />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    const boton = await screen.findByRole("button", { name: "Entrando…" });
    expect(boton).toBeDisabled();
    responder({});
    await screen.findByRole("button", { name: "Iniciar sesión" });
  });
});
