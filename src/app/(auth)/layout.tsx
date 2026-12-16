import type { ReactNode } from "react";
import { PresentacionInicio } from "@/components/auth/PresentacionInicio";
import { Marca } from "@/components/Marca";

/** Marco de las páginas de acceso: presentación a la izquierda, acceso a la derecha. */
export default function LayoutAcceso({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-borde-suave">
        <p className="mx-auto w-full max-w-7xl px-6 py-5 sm:px-12">
          <Marca />
        </p>
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-12 px-6 py-12 sm:px-12 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-20 lg:py-20">
        {/* En pantallas angostas el acceso va primero. */}
        <div className="order-2 lg:order-1">
          <PresentacionInicio />
        </div>
        <div className="order-1 lg:order-2">{children}</div>
      </main>
    </>
  );
}
