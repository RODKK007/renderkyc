import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  titulo?: string;
  children: ReactNode;
}

export function Card({ titulo, children, className = "", ...props }: CardProps) {
  return (
    <section
      className={`rounded-xl border border-borde-suave bg-superficie p-6 shadow-sm ${className}`.trim()}
      {...props}
    >
      {titulo && (
        <h2 className="mb-4 text-xl font-bold text-texto">{titulo}</h2>
      )}
      {children}
    </section>
  );
}
