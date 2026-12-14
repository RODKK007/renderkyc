import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const auth = {
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
  crearClienteServidor: vi.fn(async () => ({ auth })),
}));

const { GET } = await import("@/app/auth/confirm/route");

function pedir(query: string) {
  return GET(new NextRequest(`http://localhost:3000/auth/confirm${query}`));
}

beforeEach(() => vi.clearAllMocks());

describe("GET /auth/confirm", () => {
  it("con un code válido inicia la sesión y lleva a /formularios", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: null });
    const r = await pedir("?code=abc");
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(r.headers.get("location")).toBe("http://localhost:3000/formularios");
  });

  it("con token_hash y type verifica el correo y lleva a /formularios", async () => {
    auth.verifyOtp.mockResolvedValue({ error: null });
    const r = await pedir("?token_hash=xyz&type=signup");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "xyz", type: "signup" });
    expect(r.headers.get("location")).toBe("http://localhost:3000/formularios");
  });

  it("si Supabase rechaza el enlace, vuelve a login con aviso", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: { code: "otp_expired" } });
    const r = await pedir("?code=vencido");
    expect(r.headers.get("location")).toBe(
      "http://localhost:3000/login?error=confirmacion",
    );
  });

  it("sin parámetros, vuelve a login con aviso y no llama a Supabase", async () => {
    const r = await pedir("");
    expect(r.headers.get("location")).toBe(
      "http://localhost:3000/login?error=confirmacion",
    );
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });
});
