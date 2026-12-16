import type { SVGProps } from "react";

/** Iconos de trazo (24×24), decorativos: el nombre accesible lo lleva el botón. */
function Icono({ children, className = "size-5", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

type P = SVGProps<SVGSVGElement>;

export const IconoLapiz = (p: P) => (
  <Icono {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M14 6l4 4" />
  </Icono>
);
export const IconoPapelera = (p: P) => (
  <Icono {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Icono>
);
export const IconoCerrar = (p: P) => (
  <Icono {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icono>
);
export const IconoChevron = (p: P) => (
  <Icono {...p}>
    <path d="M6 9l6 6 6-6" />
  </Icono>
);
export const IconoMas = (p: P) => (
  <Icono {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icono>
);
export const IconoOjo = (p: P) => (
  <Icono {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icono>
);
export const IconoAsa = (p: P) => (
  <Icono {...p} fill="currentColor" stroke="none">
    {[6, 12, 18].flatMap((y) =>
      [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />),
    )}
  </Icono>
);
export const IconoFlechaArriba = (p: P) => (
  <Icono {...p}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icono>
);
export const IconoFlechaAbajo = (p: P) => (
  <Icono {...p}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icono>
);

export const IconoDescarga = (p: P) => (
  <Icono {...p}>
    <path d="M12 4v11" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 20h14" />
  </Icono>
);

export const IconoArchivo = (p: P) => (
  <Icono {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
    <path d="M9 13h6M9 17h4" />
  </Icono>
);

export const IconoArchivoMarcado = (p: P) => (
  <Icono {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
    <path d="M9 15l2 2 4-4" />
  </Icono>
);

export const IconoOjoTachado = (p: P) => (
  <Icono {...p}>
    <path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9" />
    <path d="M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <path d="M3 3l18 18" />
  </Icono>
);

export const IconoDeshacer = (p: P) => (
  <Icono {...p}>
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Icono>
);

export const IconoRehacer = (p: P) => (
  <Icono {...p}>
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Icono>
);

export const IconoAyuda = (p: P) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" />
    <path d="M12 17h.01" />
  </Icono>
);
export const IconoSalir = (p: P) => (
  <Icono {...p}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
    <path d="M10 16l-4-4 4-4M6 12h10" />
  </Icono>
);
