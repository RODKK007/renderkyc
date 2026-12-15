import { crearClienteNavegador } from "@/lib/supabase/client";
import { crearAlmacenNavegador, type AlmacenFormularios } from "./formularios";
import { conSubidaInicial } from "./subida-inicial";
import { crearAlmacenSupabase } from "./supabase";

let instancia: AlmacenFormularios | undefined;

/**
 * Almacén que usa la app: los formularios de la cuenta, en Supabase. La
 * primera vez sube los que estaban guardados solo en este navegador.
 * Solo para componentes del navegador ("use client").
 */
export function almacenApp(): AlmacenFormularios {
  return (instancia ??= conSubidaInicial(
    crearAlmacenSupabase(crearClienteNavegador()),
    crearAlmacenNavegador(),
    globalThis.localStorage,
  ));
}
