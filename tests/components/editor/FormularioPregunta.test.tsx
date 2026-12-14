import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormularioPregunta } from "@/components/editor/FormularioPregunta";
import type { Pregunta } from "@/lib/template/schema";

const pep: Pregunta = { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true };

function renderizar(props: Partial<Parameters<typeof FormularioPregunta>[0]> = {}) {
  const alGuardar = vi.fn<(p: Pregunta) => void>();
  const alCancelar = vi.fn();
  render(
    <FormularioPregunta
      origenes={[]}
      alGuardar={alGuardar}
      alCancelar={alCancelar}
      generarId={() => "nueva"}
      {...props}
    />,
  );
  return { alGuardar, alCancelar };
}

const guardar = () => userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));

describe("FormularioPregunta", () => {
  it("abre con el foco en el texto de la pregunta", () => {
    renderizar();
    expect(screen.getByRole("form", { name: "Nueva pregunta" })).toBeInTheDocument();
    expect(screen.getByLabelText("Texto de la pregunta")).toHaveFocus();
  });

  it("guarda una pregunta de texto corto con formato moneda", async () => {
    const { alGuardar } = renderizar();
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Ingreso mensual");
    await userEvent.click(screen.getByRole("radio", { name: "Moneda" }));
    await guardar();
    expect(alGuardar).toHaveBeenCalledWith({
      id: "nueva",
      texto: "Ingreso mensual",
      tipo: "texto_corto",
      formato: "moneda",
      obligatoria: true,
    });
  });

  it("ofrece los 8 tipos como opciones de un solo grupo", () => {
    renderizar();
    const grupo = screen.getByRole("radiogroup", { name: "Tipo de pregunta" });
    expect(grupo.querySelectorAll("input[type=radio]")).toHaveLength(8);
    expect(screen.getByRole("radio", { name: "Texto corto" })).toBeChecked();
  });

  it("al editar una pregunta de porcentaje marca «Porcentaje»", () => {
    renderizar({ inicial: { id: "x", texto: "x", tipo: "texto_corto", formato: "porcentaje", obligatoria: true } });
    expect(screen.getByRole("radio", { name: "Porcentaje" })).toBeChecked();
  });

  it("no guarda sin texto y muestra el error junto al campo", async () => {
    const { alGuardar } = renderizar();
    await guardar();
    expect(alGuardar).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Texto de la pregunta")).toHaveAccessibleDescription(
      "Escribe el texto de la pregunta.",
    );
  });

  it("guarda una lista con opciones propias (una por línea) y «Otra, especifique»", async () => {
    const { alGuardar } = renderizar();
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Estado civil");
    await userEvent.click(screen.getByRole("radio", { name: "Lista de opciones" }));
    await userEvent.click(screen.getByRole("radio", { name: "Escribir mis propias opciones" }));
    await userEvent.type(
      screen.getByLabelText("Opciones"),
      " Soltero{Enter}{Enter}Casado {Enter}",
    );
    await userEvent.click(screen.getByRole("checkbox", { name: /Otra, especifique/ }));
    await userEvent.click(screen.getByRole("switch", { name: "Obligatoria" }));
    await guardar();
    expect(alGuardar).toHaveBeenCalledWith({
      id: "nueva",
      texto: "Estado civil",
      tipo: "lista_opciones",
      opciones: ["Soltero", "Casado"],
      permiteOtra: true,
      obligatoria: false,
    });
  });

  it("guarda una lista que permite varias respuestas", async () => {
    const { alGuardar } = renderizar();
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Productos de interés");
    await userEvent.click(screen.getByRole("radio", { name: "Lista de opciones" }));
    await userEvent.click(screen.getByRole("radio", { name: "Escribir mis propias opciones" }));
    await userEvent.type(screen.getByLabelText("Opciones"), "Fondos{Enter}Bonos");
    await userEvent.click(screen.getByRole("checkbox", { name: /Permitir varias respuestas/ }));
    await guardar();
    expect(alGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ opciones: ["Fondos", "Bonos"], seleccionMultiple: true }),
    );
  });

  it("al editar una lista de varias respuestas la casilla aparece marcada", () => {
    renderizar({
      inicial: {
        id: "m",
        texto: "P",
        tipo: "lista_opciones",
        opciones: ["A", "B"],
        seleccionMultiple: true,
        obligatoria: true,
      },
    });
    expect(screen.getByRole("checkbox", { name: /Permitir varias respuestas/ })).toBeChecked();
  });

  it("exige al menos 2 opciones en una lista propia", async () => {
    const { alGuardar } = renderizar();
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Estado civil");
    await userEvent.click(screen.getByRole("radio", { name: "Lista de opciones" }));
    await userEvent.click(screen.getByRole("radio", { name: "Escribir mis propias opciones" }));
    await userEvent.type(screen.getByLabelText("Opciones"), "Soltero");
    await guardar();
    expect(alGuardar).not.toHaveBeenCalled();
    expect(screen.getByText("La lista necesita al menos 2 opciones.")).toBeInTheDocument();
  });

  it("guarda una lista ya preparada sin copiar sus opciones", async () => {
    const { alGuardar } = renderizar();
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "País de nacimiento");
    await userEvent.click(screen.getByRole("radio", { name: "Lista de opciones" }));
    await userEvent.click(screen.getByRole("radio", { name: "Usar una lista ya preparada" }));
    await userEvent.selectOptions(screen.getByLabelText("Lista"), "pais");
    await guardar();
    expect(alGuardar).toHaveBeenCalledWith({
      id: "nueva",
      texto: "País de nacimiento",
      tipo: "lista_opciones",
      listaPredefinida: "pais",
      obligatoria: true,
    });
  });

  it("no ofrece condición si no hay preguntas anteriores de Sí/No o lista", () => {
    renderizar();
    expect(screen.getByRole("switch", { name: "Mostrar solo si…" })).toBeDisabled();
  });

  it("guarda una condición sobre una pregunta anterior", async () => {
    const { alGuardar } = renderizar({ origenes: [pep] });
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Cargo");
    await userEvent.click(screen.getByRole("switch", { name: "Mostrar solo si…" }));
    expect(screen.getByLabelText("Depende de la pregunta")).toHaveDisplayValue("¿Es PEP?");
    await userEvent.selectOptions(screen.getByLabelText("Respuesta esperada"), "Sí");
    await guardar();
    expect(alGuardar.mock.calls[0][0].condicion).toEqual({
      preguntaId: "pep",
      valorEsperado: "Sí",
    });
  });

  it("al editar, carga la pregunta y conserva su id; Cancelar avisa", async () => {
    const inicial: Pregunta = {
      id: "cargo",
      texto: "Cargo",
      tipo: "texto_corto",
      obligatoria: false,
      condicion: { preguntaId: "pep", valorEsperado: "No" },
    };
    const { alGuardar, alCancelar } = renderizar({ inicial, origenes: [pep] });
    expect(screen.getByRole("form", { name: "Editar pregunta" })).toBeInTheDocument();
    expect(screen.getByLabelText("Texto de la pregunta")).toHaveValue("Cargo");
    expect(screen.getByLabelText("Respuesta esperada")).toHaveDisplayValue("No");

    await guardar();
    expect(alGuardar).toHaveBeenCalledWith(inicial);

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(alCancelar).toHaveBeenCalled();
  });

  it("Escape cancela la edición", async () => {
    const { alCancelar } = renderizar();
    await userEvent.keyboard("{Escape}");
    expect(alCancelar).toHaveBeenCalled();
  });
});

describe("FormularioPregunta con preguntas que cambian", () => {
  it("si la pregunta de la que depende desaparece, no guarda y pide elegir otra", async () => {
    const alGuardar = vi.fn();
    const otra: Pregunta = { id: "otra", texto: "¿Otra?", tipo: "si_no", obligatoria: true };
    const props = { alGuardar, alCancelar: vi.fn(), generarId: () => "nueva" };
    const { rerender } = render(<FormularioPregunta origenes={[pep, otra]} {...props} />);
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Cargo");
    await userEvent.click(screen.getByRole("switch", { name: "Mostrar solo si…" }));

    rerender(<FormularioPregunta origenes={[otra]} {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));
    expect(alGuardar).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Depende de la pregunta")).toHaveAccessibleDescription(
      "La pregunta elegida ya no existe. Elige otra.",
    );

    await userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));
    expect(alGuardar.mock.calls[0][0].condicion.preguntaId).toBe("otra");
  });
});

describe("al guardar con errores", () => {
  it("lleva la vista de forma suave al primer campo con error y lo enfoca", async () => {
    const desplazar = vi.fn();
    Element.prototype.scrollIntoView = desplazar;
    const { alGuardar } = renderizar();
    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Estado civil");
    await userEvent.click(screen.getByRole("radio", { name: "Lista de opciones" }));
    await userEvent.click(screen.getByRole("radio", { name: "Escribir mis propias opciones" }));
    await userEvent.type(screen.getByLabelText("Opciones"), "Soltero");
    await userEvent.click(screen.getByRole("switch", { name: "Obligatoria" }));
    await guardar();
    expect(alGuardar).not.toHaveBeenCalled();
    const opciones = screen.getByLabelText("Opciones");
    expect(opciones).toHaveFocus();
    expect(desplazar.mock.contexts[desplazar.mock.contexts.length - 1]).toBe(opciones);
    expect(desplazar).toHaveBeenLastCalledWith(
      expect.objectContaining({ behavior: "smooth", block: "center" }),
    );
  });

  it("sin texto de la pregunta, vuelve al campo del texto", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderizar();
    await userEvent.click(screen.getByRole("switch", { name: "Obligatoria" }));
    await guardar();
    expect(screen.getByLabelText("Texto de la pregunta")).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
