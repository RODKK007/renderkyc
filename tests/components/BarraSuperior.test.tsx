import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BotonCerrarSesion, InicialUsuario } from "@/components/BarraSuperior";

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

describe("BotonCerrarSesion", () => {
  it("es un botón de enviar con nombre accesible y ayuda al pasar el mouse", () => {
    render(<BotonCerrarSesion />);
    const boton = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(boton).toHaveAttribute("type", "submit");
    expect(boton).toHaveAttribute("title", "Cerrar sesión");
  });

  it("es discreto: en el celular solo el icono, en un cuadro de 44 px fácil de tocar", () => {
    render(<BotonCerrarSesion />);
    const boton = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(boton).toHaveClass("size-11", "sm:w-auto");
    expect(boton).not.toHaveClass("px-5");
    expect(boton.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // El texto solo se ve en pantallas más anchas.
    expect(screen.getByText("Cerrar sesión")).toHaveClass("hidden", "sm:inline");
  });
});
