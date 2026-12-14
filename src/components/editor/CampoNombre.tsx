"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";

export interface CampoNombreProps {
  label: string;
  inicial: string;
  mensajeVacio: string;
  alGuardar: (nombre: string) => void;
  alCancelar: () => void;
}

/** Formulario en línea para cambiar un nombre (formulario o sección). */
export function CampoNombre({ label, inicial, mensajeVacio, alGuardar, alCancelar }: CampoNombreProps) {
  const [valor, setValor] = useState(inicial);
  const [error, setError] = useState<string>();
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!valor.trim()) {
      setError(mensajeVacio);
      return;
    }
    alGuardar(valor);
  }

  return (
    <form
      noValidate
      onSubmit={enviar}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          alCancelar();
        }
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <div className="min-w-64 flex-1">
        <Input
          ref={ref}
          label={label}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          error={error}
        />
      </div>
      <div className="flex gap-3">
        <Button type="submit">Guardar nombre</Button>
        <Button variante="secundario" onClick={alCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
