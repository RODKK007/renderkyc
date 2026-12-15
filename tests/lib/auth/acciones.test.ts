import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = {
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
  crearClienteServidor: vi.fn(async () => ({ auth })),
}));

// redirect() de Next interrumpe el render lanzando un error; lo imitamos.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ origin: "http://localhost:3000" })),
}));

const { iniciarSesion, registrarse, cerrarSesion } = await import(
  "@/lib/auth/acciones"
);

function datos(campos: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("iniciarSesion", () => {
  it("devuelve errores por campo y no llama a Supabase si los datos no son válidos", async () => {
    const estado = await iniciarSesion({}, datos({ correo: "ana", contrasena: "" }));
    expect(estado.errores?.correo).toBe("Escribe un correo válido.");
    expect(estado.errores?.contrasena).toBe("Escribe tu contraseña.");
    expect(estado.valores?.correo).toBe("ana");
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("muestra el error de Supabase traducido", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { code: "invalid_credentials" },
    });
    const estado = await iniciarSesion(
      {},
      datos({ correo: "ana.prueba@ejemplo.com", contrasena: "mala" }),
    );
    expect(estado.mensaje).toBe("Correo o contraseña incorrectos.");
  });

  it("entra y redirige a /formularios", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(
      iniciarSesion({}, datos({ correo: "ana.prueba@ejemplo.com", contrasena: "buena" })),
    ).rejects.toThrow("REDIRECT:/formularios");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "ana.prueba@ejemplo.com",
      password: "buena",
    });
  });

  it("respeta ?siguiente= si es una ruta interna", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(
      iniciarSesion(
        {},
        datos({
          correo: "ana.prueba@ejemplo.com",
          contrasena: "buena",
          siguiente: "/formularios/abc",
        }),
      ),
    ).rejects.toThrow("REDIRECT:/formularios/abc");
  });

  it("ignora ?siguiente= si apunta a otro sitio", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(
      iniciarSesion(
        {},
        datos({
          correo: "ana.prueba@ejemplo.com",
          contrasena: "buena",
          siguiente: "https://sitio-malo.com",
        }),
      ),
    ).rejects.toThrow("REDIRECT:/formularios");
  });
});

describe("registrarse", () => {
  const validos = {
    correo: "ana.prueba@ejemplo.com",
    contrasena: "clave-segura-1",
    confirmacion: "clave-segura-1",
  };

  it("devuelve errores si las contraseñas no coinciden", async () => {
    const estado = await registrarse({}, datos({ ...validos, confirmacion: "otra" }));
    expect(estado.errores?.confirmacion).toBe("Las contraseñas no coinciden.");
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("crea la cuenta con el enlace de confirmación hacia /auth/confirm", async () => {
    auth.signUp.mockResolvedValue({ error: null });
    const estado = await registrarse({}, datos(validos));
    expect(estado.enviado).toBe(true);
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "ana.prueba@ejemplo.com",
      password: "clave-segura-1",
      options: { emailRedirectTo: "http://localhost:3000/auth/confirm" },
    });
  });

  it("avisa si el correo ya tiene cuenta (Supabase responde sin identidades)", async () => {
    auth.signUp.mockResolvedValue({
      data: { user: { id: "x", identities: [] } },
      error: null,
    });
    const estado = await registrarse({}, datos(validos));
    expect(estado.enviado).toBeFalsy();
    // El aviso va en el campo del correo, que es el que hay que cambiar.
    expect(estado.errores?.correo).toBe(
      "Ya existe una cuenta con este correo. Inicia sesión con él o usa otro correo.",
    );
    expect(estado.mensaje).toBeUndefined();
    expect(estado.valores?.correo).toBe("ana.prueba@ejemplo.com");
  });

  it.each(["user_already_exists", "email_exists"])(
    "si Supabase dice %s, el aviso va en el campo del correo",
    async (code) => {
      auth.signUp.mockResolvedValue({ data: {}, error: { code } });
      const estado = await registrarse({}, datos(validos));
      expect(estado.errores?.correo).toBe(
        "Ya existe una cuenta con este correo. Inicia sesión con él o usa otro correo.",
      );
      expect(estado.mensaje).toBeUndefined();
    },
  );

  it("explica en el campo del correo por qué no se acepta un correo que parece válido", async () => {
    auth.signUp.mockResolvedValue({ data: {}, error: { code: "email_address_invalid" } });
    const estado = await registrarse({}, datos(validos));
    expect(estado.errores?.correo).toBe(
      "No se puede crear una cuenta con este correo. Revisa que esté bien escrito y que " +
        "sea un correo real: los correos de prueba (por ejemplo, de example.com) no se aceptan.",
    );
    expect(estado.mensaje).toBeUndefined();
  });

  it("si la cuenta queda lista sin confirmar el correo, entra directo en vez de pedir revisar el correo", async () => {
    auth.signUp.mockResolvedValue({
      data: { user: { id: "x", identities: [{ id: "i" }] }, session: { access_token: "t" } },
      error: null,
    });
    await expect(registrarse({}, datos(validos))).rejects.toThrow("REDIRECT:/formularios");
  });

  it("guarda el correo sin espacios de más", async () => {
    auth.signUp.mockResolvedValue({ error: null });
    const estado = await registrarse({}, datos({ ...validos, correo: "  ana.prueba@ejemplo.com " }));
    expect(auth.signUp.mock.calls[0][0].email).toBe("ana.prueba@ejemplo.com");
    expect(estado.valores?.correo).toBe("ana.prueba@ejemplo.com");
  });

  it("si NEXT_PUBLIC_SITE_URL está definida, la usa e ignora los encabezados", async () => {
    // El encabezado origin simulado es http://localhost:3000; debe ignorarse.
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://renderkyc.vercel.app/");
    auth.signUp.mockResolvedValue({ error: null });
    await registrarse({}, datos(validos));
    expect(auth.signUp.mock.calls[0][0].options.emailRedirectTo).toBe(
      "https://renderkyc.vercel.app/auth/confirm",
    );
    vi.unstubAllEnvs();
  });

  it("arma el enlace con host y protocolo si no llega el encabezado origin", async () => {
    const { headers } = await import("next/headers");
    vi.mocked(headers).mockResolvedValueOnce(
      new Headers({ host: "renderkyc.vercel.app", "x-forwarded-proto": "https" }),
    );
    auth.signUp.mockResolvedValue({ error: null });
    await registrarse({}, datos(validos));
    expect(auth.signUp.mock.calls[0][0].options.emailRedirectTo).toBe(
      "https://renderkyc.vercel.app/auth/confirm",
    );
  });

  it("muestra el error de Supabase traducido", async () => {
    auth.signUp.mockResolvedValue({ error: { code: "weak_password" } });
    const estado = await registrarse({}, datos(validos));
    expect(estado.enviado).toBeFalsy();
    expect(estado.mensaje).toBe(
      "Esa contraseña es muy débil. Usa una más larga o variada.",
    );
  });
});

describe("cerrarSesion", () => {
  it("cierra la sesión y vuelve a /login", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await expect(cerrarSesion()).rejects.toThrow("REDIRECT:/login");
    // "local" borra la sesión de este navegador antes de llamar a la red,
    // así que se puede salir aunque Supabase no responda.
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});
