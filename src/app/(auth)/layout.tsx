import type { ReactNode } from "react";

/** Marco común de las páginas de acceso: centrado y con el nombre de la app. */
export default function LayoutAcceso({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <header className="flex flex-col gap-1 text-center">
        <p className="text-3xl font-bold text-primario">RenderKYC</p>
        <p className="text-base text-texto-suave">
          Formularios de debida diligencia, sin escribir código.
        </p>
      </header>
      {children}
    </main>
  );
}
