/** Estado que devuelven las acciones de acceso a los formularios (useActionState). */
export interface EstadoFormulario {
  /** Error de cada campo, por nombre de campo. */
  errores?: Record<string, string>;
  /** Error general (por ejemplo, credenciales incorrectas). */
  mensaje?: string;
  /** Registro: se envió el correo de confirmación. */
  enviado?: boolean;
  /** Valores a conservar en el formulario tras un error (nunca la contraseña). */
  valores?: { correo?: string };
}
