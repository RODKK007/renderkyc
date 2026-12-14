export const RUTA_INICIO = "/formularios";
export const RUTA_LOGIN = "/login";

const RUTAS_PROTEGIDAS = [RUTA_INICIO];
const RUTAS_SOLO_SIN_SESION = [RUTA_LOGIN, "/registro"];

function coincide(pathname: string, ruta: string) {
  return pathname === ruta || pathname.startsWith(`${ruta}/`);
}

/**
 * Decide a dónde redirigir según la ruta y si hay sesión.
 * Devuelve la ruta destino, o null si se puede seguir.
 */
export function decidirRedireccion(
  pathname: string,
  autenticado: boolean,
): string | null {
  if (!autenticado && RUTAS_PROTEGIDAS.some((r) => coincide(pathname, r))) {
    return `${RUTA_LOGIN}?siguiente=${encodeURIComponent(pathname)}`;
  }
  if (autenticado && RUTAS_SOLO_SIN_SESION.some((r) => coincide(pathname, r))) {
    return RUTA_INICIO;
  }
  return null;
}

/**
 * Solo acepta rutas internas ("/algo"). Evita que ?siguiente= se use para
 * mandar al usuario a otro sitio (redirección abierta).
 */
export function rutaSegura(valor: string | null | undefined): string | null {
  if (!valor || !valor.startsWith("/")) return null;
  // Se interpreta igual que lo haría el navegador (que, por ejemplo, borra
  // tabulaciones y convierte "\" en "/") y se exige que siga en este sitio.
  const base = "http://renderkyc.invalid";
  let url: URL;
  try {
    url = new URL(valor, base);
  } catch {
    return null;
  }
  if (url.origin !== base) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}
