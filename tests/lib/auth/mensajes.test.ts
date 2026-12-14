import { describe, expect, it } from "vitest";
import { traducirErrorAuth } from "@/lib/auth/mensajes";

describe("traducirErrorAuth", () => {
  it.each([
    ["invalid_credentials", "Correo o contraseña incorrectos."],
    ["email_not_confirmed", "Todavía no confirmas tu correo. Revisa tu bandeja de entrada."],
    ["user_already_exists", "Ya existe una cuenta con ese correo. Inicia sesión."],
    ["weak_password", "Esa contraseña es muy débil. Usa una más larga o variada."],
    ["over_email_send_rate_limit", "Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo."],
    ["email_address_invalid", "Ese correo no es válido."],
    ["signup_disabled", "El registro de cuentas está desactivado."],
  ])("traduce %s", (code, esperado) => {
    expect(traducirErrorAuth({ code })).toBe(esperado);
  });

  it("usa un mensaje genérico para códigos desconocidos o sin código", () => {
    const generico = "Algo salió mal. Inténtalo de nuevo en unos minutos.";
    expect(traducirErrorAuth({ code: "algo_raro" })).toBe(generico);
    expect(traducirErrorAuth({})).toBe(generico);
  });
});
