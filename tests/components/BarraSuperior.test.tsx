import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InicialUsuario } from "@/components/BarraSuperior";

describe("InicialUsuario", () => {
  it("muestra la inicial del correo en un círculo, oculta a lectores de pantalla, y el correo en texto", () => {
    render(<InicialUsuario correo="ana.prueba@ejemplo.com" />);
    expect(screen.getByText("A")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("ana.prueba@ejemplo.com")).toBeInTheDocument();
  });

  it("sin correo muestra un signo genérico en vez de un círculo vacío", () => {
    render(<InicialUsuario correo="" />);
    expect(screen.getByText("?")).toHaveAttribute("aria-hidden", "true");
  });
});
