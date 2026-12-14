"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, clasesBoton } from "@/components/ui";
import { almacenNavegador, type AlmacenFormularios } from "@/lib/almacen/formularios";
import { crearFormulario } from "@/lib/template/default-kyc";
import { ETIQUETAS_PERSONA } from "@/lib/template/etiquetas";
import type { Formulario, TipoPersona } from "@/lib/template/schema";

const formatoFecha = new Intl.DateTimeFormat("es-PA", { dateStyle: "long", timeStyle: "short" });

export function ListaFormularios({ almacen = almacenNavegador() }: { almacen?: AlmacenFormularios }) {
  const router = useRouter();
  const [formularios, setFormularios] = useState<Formulario[] | null>(null);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let vigente = true;
    almacen.listar().then(
      (lista) => vigente && setFormularios(lista),
      () => vigente && setFormularios([]),
    );
    return () => {
      vigente = false;
    };
  }, [almacen]);

  async function crear(tipo: TipoPersona) {
    setCreando(true);
    setError(undefined);
    const nuevo = crearFormulario(tipo);
    try {
      await almacen.guardar(nuevo);
      router.push(`/formularios/${nuevo.id}`);
    } catch {
      setError("No se pudo crear el formulario. Inténtalo de nuevo.");
      setCreando(false);
    }
  }

  async function eliminar(f: Formulario) {
    if (!window.confirm(`¿Eliminar el formulario «${f.titulo}»? No se puede deshacer.`)) return;
    setError(undefined);
    try {
      await almacen.eliminar(f.id);
      setFormularios(await almacen.listar());
    } catch {
      setError("No se pudo eliminar el formulario. Inténtalo de nuevo.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          <Button disabled={creando} onClick={() => crear("natural")}>
            Nuevo formulario: persona natural
          </Button>
          <Button variante="secundario" disabled={creando} onClick={() => crear("juridica")}>
            Nuevo formulario: persona jurídica
          </Button>
        </div>
        <p className="text-sm text-texto-suave">
          Cada formulario nuevo parte de una plantilla base que puedes cambiar. Por ahora los
          formularios se guardan solo en este navegador.
        </p>
        {error && (
          <p role="alert" className="text-base font-medium text-peligro">
            {error}
          </p>
        )}
      </div>

      {formularios === null ? (
        <p className="text-base text-texto-suave">Cargando formularios…</p>
      ) : formularios.length === 0 ? (
        <Card titulo="Todavía no tienes formularios">
          <p className="text-base text-texto-suave">
            Crea el primero con uno de los botones de arriba.
          </p>
        </Card>
      ) : (
        <ul aria-label="Formularios guardados" className="flex flex-col gap-3">
          {formularios.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-borde-suave bg-superficie p-5 shadow-sm"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="text-xl font-bold text-texto">{f.titulo}</h2>
                <p className="text-base text-texto-suave">
                  {`${ETIQUETAS_PERSONA[f.tipoPersona]} · Actualizado el ${formatoFecha.format(new Date(f.actualizadoEn))}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/formularios/${f.id}`}
                  aria-label={`Editar «${f.titulo}»`}
                  className={clasesBoton("primario")}
                >
                  Editar
                </Link>
                <Button
                  variante="peligro-secundario"
                  aria-label={`Eliminar «${f.titulo}»`}
                  onClick={() => eliminar(f)}
                >
                  Eliminar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
