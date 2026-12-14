import { describe, expect, it } from "vitest";
import {
  esquemaLogin,
  esquemaRegistro,
  erroresPorCampo,
} from "@/lib/auth/validacion";

describe("esquemaLogin", () => {
  it("acepta un correo y una contraseña", () => {
    const r = esquemaLogin.safeParse({
      correo: "ana.prueba@ejemplo.com",
      contrasena: "cualquiera",
    });
    expect(r.success).toBe(true);
  });

  it("quita espacios del correo", () => {
    const r = esquemaLogin.safeParse({
      correo: "  ana.prueba@ejemplo.com ",
      contrasena: "x",
    });
    expect(r.success && r.data.correo).toBe("ana.prueba@ejemplo.com");
  });

  it("rechaza un correo inválido con un mensaje en español", () => {
    const r = esquemaLogin.safeParse({ correo: "ana", contrasena: "x" });
    expect(r.success).toBe(false);
    expect(erroresPorCampo(r.error!).correo).toBe("Escribe un correo válido.");
  });

  it("pide la contraseña si está vacía", () => {
    const r = esquemaLogin.safeParse({
      correo: "ana.prueba@ejemplo.com",
      contrasena: "",
    });
    expect(erroresPorCampo(r.error!).contrasena).toBe("Escribe tu contraseña.");
  });
});

describe("esquemaRegistro", () => {
  const valido = {
    correo: "ana.prueba@ejemplo.com",
    contrasena: "clave-segura-1",
    confirmacion: "clave-segura-1",
  };

  it("acepta datos válidos", () => {
    expect(esquemaRegistro.safeParse(valido).success).toBe(true);
  });

  it("exige al menos 8 caracteres en la contraseña", () => {
    const r = esquemaRegistro.safeParse({
      ...valido,
      contrasena: "corta",
      confirmacion: "corta",
    });
    expect(erroresPorCampo(r.error!).contrasena).toBe(
      "La contraseña debe tener al menos 8 caracteres.",
    );
  });

  it("marca el error en la confirmación si las contraseñas no coinciden", () => {
    const r = esquemaRegistro.safeParse({ ...valido, confirmacion: "otra-clave-1" });
    expect(erroresPorCampo(r.error!).confirmacion).toBe(
      "Las contraseñas no coinciden.",
    );
  });
});
