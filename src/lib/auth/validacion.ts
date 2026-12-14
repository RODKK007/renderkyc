import { z } from "zod";

const correo = z
  .string()
  .trim()
  .pipe(z.email({ error: "Escribe un correo válido." }));

export const esquemaLogin = z.object({
  correo,
  contrasena: z.string().min(1, { error: "Escribe tu contraseña." }),
});

export const esquemaRegistro = z
  .object({
    correo,
    contrasena: z
      .string()
      .min(8, { error: "La contraseña debe tener al menos 8 caracteres." }),
    confirmacion: z.string(),
  })
  .refine((datos) => datos.contrasena === datos.confirmacion, {
    error: "Las contraseñas no coinciden.",
    path: ["confirmacion"],
  });

export type DatosLogin = z.infer<typeof esquemaLogin>;
export type DatosRegistro = z.infer<typeof esquemaRegistro>;

/** Primer mensaje de error de cada campo, listo para mostrar junto al campo. */
export function erroresPorCampo(error: z.ZodError): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "formulario");
    errores[campo] ??= issue.message;
  }
  return errores;
}
