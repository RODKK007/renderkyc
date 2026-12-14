import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentacionInicio } from "@/components/auth/PresentacionInicio";
import { TarjetaAcceso } from "@/components/auth/TarjetaAcceso";

describe("PresentacionInicio", () => {
  it("explica qué es la app en tres pasos", () => {
    render(<PresentacionInicio />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Crea formularios KYC sin escribir código" }),
    ).toBeInTheDocument();
    const pasos = within(screen.getByRole("list", { name: "Cómo funciona" })).getAllByRole("listitem");
    expect(pasos.map((p) => p.querySelector("h2")?.textContent)).toEqual([
      "Arma tu formulario",
      "Revisa en vivo",
      "Exporta",
    ]);
  });
});

describe("TarjetaAcceso", () => {
  it("es una región con título y subtítulo", () => {
    render(
      <TarjetaAcceso titulo="Iniciar sesión" subtitulo="Ingresa con tu correo y contraseña">
        <p>form</p>
      </TarjetaAcceso>,
    );
    const region = screen.getByRole("region", { name: "Iniciar sesión" });
    expect(region).toHaveAccessibleDescription("Ingresa con tu correo y contraseña");
  });
});
