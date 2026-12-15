import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { VistaPrevia } from "@/components/preview/VistaPrevia";
import { crearFormularioNatural } from "@/lib/template/default-kyc";

function renderizar() {
  const formulario = crearFormularioNatural();
  render(<VistaPrevia formulario={formulario} />);
  return formulario;
}

describe("VistaPrevia", () => {
  it("muestra el título y las secciones numeradas", () => {
    renderizar();
    expect(screen.getByRole("heading", { name: "KYC persona natural" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1. Datos personales" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "6. Declaración jurada y firma" }),
    ).toBeInTheDocument();
  });

  it("muestra el control que corresponde a cada tipo y formato", () => {
    renderizar();
    expect(screen.getByLabelText(/^Fecha de nacimiento/)).toHaveAttribute("type", "date");
    expect(screen.getByLabelText(/^Dirección de residencia/).tagName).toBe("TEXTAREA");
    const ingreso = screen.getByLabelText(/^Ingreso mensual aproximado/);
    expect(ingreso).toHaveAttribute("inputmode", "decimal");
    expect(ingreso.parentElement).toHaveTextContent("B/.");
    expect(screen.getByLabelText(/^Porcentaje de su patrimonio/).parentElement).toHaveTextContent(
      "%",
    );
  });

  it("marca las preguntas obligatorias", () => {
    renderizar();
    expect(screen.getByText("Nombre completo").parentElement).toHaveTextContent("*");
  });

  it("resuelve las listas ya preparadas desde el código", () => {
    renderizar();
    const nacionalidad = screen.getByLabelText(/^Nacionalidad/);
    expect(within(nacionalidad).getByRole("option", { name: "Panamá" })).toBeInTheDocument();
  });

  it("pide especificar cuando se elige «Otra, especifique»", async () => {
    renderizar();
    expect(screen.queryByLabelText(/^Especifique/)).not.toBeInTheDocument();
    await userEvent.selectOptions(
      screen.getByLabelText(/^Origen principal de los fondos/),
      "Otra, especifique",
    );
    expect(screen.getByLabelText(/^Especifique/)).toBeInTheDocument();
  });

  it("muestra el detalle de PEP solo si se responde Sí", async () => {
    renderizar();
    const pep = screen.getByRole("radiogroup", { name: /Es usted, o ha sido en los últimos dos años, una persona expuesta/ });
    expect(screen.queryByLabelText(/^Cargo público/)).not.toBeInTheDocument();

    await userEvent.click(within(pep).getByRole("radio", { name: "Sí" }));
    expect(screen.getByLabelText(/^Cargo público/)).toHaveAccessibleDescription(
      /^Este campo aparece solo porque la respuesta a «¿Es usted, o ha sido en los últimos dos años, una persona expuesta.*» es «Sí»\.$/,
    );

    await userEvent.click(within(pep).getByRole("radio", { name: "No" }));
    expect(screen.queryByLabelText(/^Cargo público/)).not.toBeInTheDocument();
  });

  it("explica que las respuestas de prueba no se guardan", () => {
    renderizar();
    expect(screen.getByText(/puedes probar las respuestas; no se guardan/)).toBeInTheDocument();
  });
});

describe("VistaPrevia con listas de varias respuestas", () => {
  it("muestra casillas que se pueden marcar a la vez y «Especifique» con «Otra»", async () => {
    const formulario = crearFormularioNatural();
    formulario.secciones[0].preguntas = [
      {
        id: "prod",
        texto: "Productos",
        tipo: "lista_opciones",
        opciones: ["Fondos", "Bonos"],
        permiteOtra: true,
        seleccionMultiple: true,
        obligatoria: true,
      },
    ];
    render(<VistaPrevia formulario={formulario} />);
    const grupo = screen.getByRole("group", { name: /Productos/ });
    const fondos = within(grupo).getByRole("checkbox", { name: "Fondos" });
    const bonos = within(grupo).getByRole("checkbox", { name: "Bonos" });
    await userEvent.click(fondos);
    await userEvent.click(bonos);
    expect(fondos).toBeChecked();
    expect(bonos).toBeChecked();
    expect(screen.queryByLabelText(/Especifique/)).toBeNull();
    await userEvent.click(
      within(grupo).getByRole("checkbox", { name: "Otra, especifique" }),
    );
    expect(screen.getByLabelText(/Especifique/)).toBeInTheDocument();
  });
});

describe("VistaPrevia: campos de párrafo", () => {
  it("no se salen de su tarjeta y crecen con el texto (navegador sin field-sizing)", async () => {
    vi.stubGlobal("CSS", { supports: () => false });
    renderizar();
    const area = screen.getByLabelText(/^Dirección de residencia/);
    expect(area).toHaveClass("w-full", "resize-none", "overflow-hidden");
    Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => 150 });
    await userEvent.type(area, "Calle 50, edificio de prueba");
    expect(area.style.height).toBe("150px");
    vi.unstubAllGlobals();
  });
});
