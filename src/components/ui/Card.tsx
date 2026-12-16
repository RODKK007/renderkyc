import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  titulo?: string;
  children: ReactNode;
}

export function Card({ titulo, children, className = "", ...props }: CardProps) {
  return (
    <section
      className={`rounded-[10px] border border-borde-medio bg-superficie p-6 shadow-xs ${className}`.trim()}
      {...props}
    >
      {titulo && (
        <h2 className="mb-4 text-xl font-semibold text-texto">{titulo}</h2>
      )}
      {children}
    </section>
  );
}
