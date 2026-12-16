import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Next.js usa estos archivos de src/app como iconos de la pestaña.
const leer = (archivo: string) => readFileSync(`src/app/${archivo}`);
// Huella del favicon que trae create-next-app (el logo de Next.js).
const FAVICON_DE_NEXT = "c28fdd2a4f31e2dc64f653962286da5c82a4cdfc518b242d32812c624e9a19a4";

describe("icono de la app", () => {
  it("icon.svg es el logo: cuadrado negro redondeado con la «R» blanca", () => {
    const svg = leer("icon.svg").toString("utf8");
    expect(svg).toMatch(/<rect[^>]*fill="#16181C"/);
    expect(svg).toMatch(/<rect[^>]*rx="/);
    expect(svg).toMatch(/fill="#FFFFFF"/);
    expect(svg).toMatch(/>R</);
  });

  it("favicon.ico ya no es el de Next.js y trae los tamaños 16, 32 y 48", () => {
    const ico = leer("favicon.ico");
    expect(createHash("sha256").update(ico).digest("hex")).not.toBe(FAVICON_DE_NEXT);
    // Cabecera ICO: reservado 0, tipo 1, cantidad de imágenes.
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const tamanos = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + i * 16] || 256);
    expect(tamanos.sort((a, b) => a - b)).toEqual([16, 32, 48]);
  });

  it("apple-icon.png mide 180 × 180 para la pantalla de inicio del celular", () => {
    const png = leer("apple-icon.png");
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  });
});
