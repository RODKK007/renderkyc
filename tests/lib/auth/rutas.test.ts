import { describe, expect, it } from "vitest";
import { decidirRedireccion, rutaSegura } from "@/lib/auth/rutas";

describe("decidirRedireccion", () => {
  it("manda a login a quien no tiene sesión y entra a /formularios", () => {
    expect(decidirRedireccion("/formularios", false)).toBe(
      "/login?siguiente=%2Fformularios",
    );
  });

  it("protege también las subrutas de /formularios", () => {
    expect(decidirRedireccion("/formularios/abc", false)).toBe(
      "/login?siguiente=%2Fformularios%2Fabc",
    );
  });

  it("no confunde rutas que solo empiezan parecido", () => {
    expect(decidirRedireccion("/formulariosx", false)).toBeNull();
  });

  it("deja pasar a quien tiene sesión", () => {
    expect(decidirRedireccion("/formularios", true)).toBeNull();
  });

  it("saca de login y registro a quien ya tiene sesión", () => {
    expect(decidirRedireccion("/login", true)).toBe("/formularios");
    expect(decidirRedireccion("/registro", true)).toBe("/formularios");
  });

  it("deja ver login y registro sin sesión", () => {
    expect(decidirRedireccion("/login", false)).toBeNull();
    expect(decidirRedireccion("/registro", false)).toBeNull();
  });
});

describe("rutaSegura", () => {
  it("acepta rutas internas", () => {
    expect(rutaSegura("/formularios/abc")).toBe("/formularios/abc");
  });

  it.each([
    [null],
    [""],
    ["https://sitio-malo.com"],
    ["//sitio-malo.com"],
    ["/\\sitio-malo.com"],
    ["formularios"],
    ["javascript:alert(1)"],
    ["/\t/sitio-malo.com"],
    ["/\n/sitio-malo.com"],
    ["/\r\n/sitio-malo.com"],
  ])("rechaza %j", (valor) => {
    expect(rutaSegura(valor)).toBeNull();
  });
});
