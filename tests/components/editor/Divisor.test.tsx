import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Divisor, limitarAncho } from "@/components/editor/Divisor";

describe("limitarAncho", () => {
  it("mantiene el ancho entre el mínimo y el máximo", () => {
    expect(limitarAncho(100, 320, 800)).toBe(320);
    expect(limitarAncho(500, 320, 800)).toBe(500);
    expect(limitarAncho(2000, 320, 800)).toBe(800);
  });
});

describe("Divisor", () => {
  it("es un separador ajustable con las flechas del teclado", () => {
    const alCambiar = vi.fn();
    render(<Divisor ancho={500} min={320} max={800} alCambiar={alCambiar} />);
    const sep = screen.getByRole("separator", { name: "Ajustar ancho del panel de secciones" });
    expect(sep).toHaveAttribute("aria-valuenow", "500");
    expect(sep).toHaveAttribute("aria-orientation", "vertical");
    fireEvent.keyDown(sep, { key: "ArrowRight" });
    expect(alCambiar).toHaveBeenLastCalledWith(532);
    fireEvent.keyDown(sep, { key: "ArrowLeft" });
    expect(alCambiar).toHaveBeenLastCalledWith(468);
    fireEvent.keyDown(sep, { key: "Home" });
    expect(alCambiar).toHaveBeenLastCalledWith(320);
    fireEvent.keyDown(sep, { key: "End" });
    expect(alCambiar).toHaveBeenLastCalledWith(800);
  });
});
