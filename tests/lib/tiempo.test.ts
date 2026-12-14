import { describe, expect, it } from "vitest";
import { haceCuanto } from "@/lib/tiempo";

const AHORA = new Date("2026-12-14T15:00:00Z");
const antes = (ms: number) => new Date(AHORA.getTime() - ms).toISOString();
const MIN = 60_000;
const DIA = 24 * 60 * MIN;

describe("haceCuanto", () => {
  it.each([
    [10_000, "Editado hace un momento"],
    [5 * MIN, "Editado hace 5 minutos"],
    [3 * 60 * MIN, "Editado hace 3 horas"],
    [DIA, "Editado ayer"],
    [2 * DIA, "Editado hace 2 días"],
    [7 * DIA, "Editado hace 1 semana"],
    [21 * DIA, "Editado hace 3 semanas"],
    [65 * DIA, "Editado hace 2 meses"],
  ])("%d ms antes → %s", (ms, texto) => {
    expect(haceCuanto(antes(ms), AHORA)).toBe(texto);
  });

  it("una fecha futura (reloj desfasado) se trata como recién editado", () => {
    expect(haceCuanto(antes(-MIN), AHORA)).toBe("Editado hace un momento");
  });
});
