const MENSAJES: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed:
    "Todavía no confirmas tu correo. Revisa tu bandeja de entrada.",
  user_already_exists: "Ya existe una cuenta con ese correo. Inicia sesión.",
  weak_password: "Esa contraseña es muy débil. Usa una más larga o variada.",
  over_email_send_rate_limit:
    "Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo.",
  email_address_invalid: "Ese correo no es válido.",
  signup_disabled: "El registro de cuentas está desactivado.",
};

const GENERICO = "Algo salió mal. Inténtalo de nuevo en unos minutos.";

/** Convierte un error de Supabase Auth en un mensaje sencillo en español. */
export function traducirErrorAuth(error: { code?: string | null }): string {
  return (error.code && MENSAJES[error.code]) || GENERICO;
}

const ERRORES_CORREO_REGISTRO: Record<string, string> = {
  user_already_exists:
    "Ya existe una cuenta con este correo. Inicia sesión con él o usa otro correo.",
  email_exists:
    "Ya existe una cuenta con este correo. Inicia sesión con él o usa otro correo.",
  email_address_invalid:
    "No se puede crear una cuenta con este correo. Revisa que esté bien escrito y que " +
    "sea un correo real: los correos de prueba (por ejemplo, de example.com) no se aceptan.",
};

/**
 * Al crear una cuenta, mensaje para el campo del correo si el error de
 * Supabase es del correo; undefined si es otro tipo de error.
 */
export function errorDeCorreoAlRegistrar(error: { code?: string | null }): string | undefined {
  return (error.code && ERRORES_CORREO_REGISTRO[error.code]) || undefined;
}
