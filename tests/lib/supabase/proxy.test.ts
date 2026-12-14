import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

let sesionValida = true;

// Simula que Supabase renueva el token durante getClaims(): llama a setAll
// con la cookie nueva y los encabezados que impiden cachear la respuesta.
vi.mock("@supabase/ssr", () => ({
  createServerClient: (_u: string, _k: string, opciones: {
    cookies: { setAll: (c: unknown[], h: Record<string, string>) => void };
  }) => ({
    auth: {
      getClaims: async () => {
        opciones.cookies.setAll(
          [{ name: "sb-token", value: "nuevo", options: { path: "/" } }],
          { "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0" },
        );
        return { data: sesionValida ? { claims: { sub: "u1" } } : null };
      },
    },
  }),
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://ejemplo.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "clave-de-prueba";

const { actualizarSesion } = await import("@/lib/supabase/proxy");

beforeEach(() => {
  sesionValida = true;
});

describe("actualizarSesion", () => {
  it("al renovar la sesión, la respuesta lleva la cookie y no se puede cachear", async () => {
    const r = await actualizarSesion(new NextRequest("http://localhost:3000/formularios"));
    expect(r.headers.get("location")).toBeNull();
    expect(r.cookies.get("sb-token")?.value).toBe("nuevo");
    expect(r.headers.get("cache-control")).toContain("no-store");
  });

  it("la redirección también conserva la cookie y los encabezados anti-caché", async () => {
    const r = await actualizarSesion(new NextRequest("http://localhost:3000/login"));
    expect(r.headers.get("location")).toBe("http://localhost:3000/formularios");
    expect(r.cookies.get("sb-token")?.value).toBe("nuevo");
    expect(r.headers.get("cache-control")).toContain("no-store");
  });

  it("sin sesión, manda a login desde una ruta protegida", async () => {
    sesionValida = false;
    const r = await actualizarSesion(new NextRequest("http://localhost:3000/formularios"));
    expect(r.headers.get("location")).toBe(
      "http://localhost:3000/login?siguiente=%2Fformularios",
    );
  });
});
