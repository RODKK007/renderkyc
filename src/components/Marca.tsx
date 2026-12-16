/** Logotipo de RenderKYC: un cuadrado negro con la «R» y el nombre al lado. */
export function Marca({ tamano = "grande" }: { tamano?: "grande" | "chico" }) {
  const chico = tamano === "chico";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={
          "flex shrink-0 items-center justify-center rounded-lg bg-primario font-bold text-white " +
          (chico ? "size-7 text-sm" : "size-8 text-base")
        }
      >
        R
      </span>
      <span className={`font-bold tracking-tight text-texto ${chico ? "text-xl" : "text-2xl"}`}>
        RenderKYC
      </span>
    </span>
  );
}
