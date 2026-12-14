import { redirect } from "next/navigation";
import { RUTA_INICIO } from "@/lib/auth/rutas";

// La entrada de la app es la lista de formularios; si no hay sesión, el
// proxy (src/proxy.ts) manda a /login.
export default function Inicio() {
  redirect(RUTA_INICIO);
}
