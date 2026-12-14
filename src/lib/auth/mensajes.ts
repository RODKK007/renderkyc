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
