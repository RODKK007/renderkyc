import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { VistaPreviaFormulario } from "@/components/formularios/VistaPreviaFormulario";
import { crearAlmacenNavegador } from "@/lib/almacen/formularios";
import { crearFormularioJuridica } from "@/lib/template/default-kyc";

beforeEach(() => localStorage.clear());

describe("VistaPreviaFormulario", () => {
  it("muestra el formulario guardado y enlaces para volver y editar", async () => {
    const almacen = crearAlmacenNavegador();
    const f = crearFormularioJuridica();
    await almacen.guardar(f);
    render(<VistaPreviaFormulario id={f.id} almacen={almacen} />);
    expect(await screen.findByRole("heading", { name: "KYC persona jurídica" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a mis formularios" })).toHaveAttribute(
      "href",
      "/formularios",
    );
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute("href", `/formularios/${f.id}`);
  });

  it("avisa si el formulario no existe", async () => {
    render(<VistaPreviaFormulario id="no-existe" almacen={crearAlmacenNavegador()} />);
    expect(await screen.findByText("No encontramos este formulario")).toBeInTheDocument();
  });
});
