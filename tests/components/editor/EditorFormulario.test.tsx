import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditorFormulario } from "@/components/editor/EditorFormulario";
import { crearAlmacenNavegador } from "@/lib/almacen/formularios";
import type { Formulario } from "@/lib/template/schema";

const FECHA = "2026-12-14T10:00:00.000Z";

function fixture(): Formulario {
  return {
    id: "f1",
    titulo: "KYC de prueba",
    tipoPersona: "natural",
    creadoEn: FECHA,
    actualizadoEn: FECHA,
    secciones: [
      {
        id: "s1",
        titulo: "Datos",
        preguntas: [{ id: "nombre", texto: "Nombre", tipo: "texto_corto", obligatoria: true }],
      },
      {
        id: "s2",
        titulo: "PEP",
        preguntas: [
          { id: "pep", texto: "¿Es PEP?", tipo: "si_no", obligatoria: true },
          {
            id: "cargo",
            texto: "Cargo público",
            tipo: "texto_corto",
            obligatoria: true,
            condicion: { preguntaId: "pep", valorEsperado: "Sí" },
          },
        ],
      },
    ],
  };
}

async function abrir(formulario: Formulario | null = fixture()) {
  const almacen = crearAlmacenNavegador();
  if (formulario) await almacen.guardar(formulario);
  render(<EditorFormulario id="f1" almacen={almacen} />);
  if (formulario) await screen.findByRole("heading", { level: 1, name: formulario.titulo });
  const editor = () => screen.getByRole("region", { name: "Secciones y preguntas" });
  const vista = () => screen.getByRole("region", { name: "Vista previa" });
  return { almacen, editor, vista };
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => vi.restoreAllMocks());

describe("EditorFormulario", () => {
  it("muestra las secciones en el editor y en la vista previa", async () => {
    const { editor, vista } = await abrir();
    expect(within(editor()).getByRole("heading", { name: "1. Datos" })).toBeInTheDocument();
    expect(within(editor()).getByRole("heading", { name: "2. PEP" })).toBeInTheDocument();
    expect(within(vista()).getByRole("heading", { name: "2. PEP" })).toBeInTheDocument();
    expect(screen.getByText("Persona natural")).toBeInTheDocument();
  });

  it("avisa si el formulario no existe", async () => {
    await abrir(null);
    expect(
      await screen.findByRole("heading", { name: "No encontramos este formulario" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Volver a mis formularios/ })).toHaveAttribute(
      "href",
      "/formularios",
    );
  });

  it("renombra una sección y lo guarda solo", async () => {
    const { almacen, editor, vista } = await abrir();
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Cambiar nombre de la sección «Datos»" }),
    );
    const campo = screen.getByLabelText("Nombre de la sección");
    expect(campo).toHaveFocus();
    await userEvent.clear(campo);
    await userEvent.type(campo, "Datos del cliente{Enter}");

    expect(
      within(editor()).getByRole("heading", { name: "1. Datos del cliente" }),
    ).toBeInTheDocument();
    expect(
      within(vista()).getByRole("heading", { name: "1. Datos del cliente" }),
    ).toBeInTheDocument();
    await waitFor(
      async () => expect((await almacen.obtener("f1"))?.secciones[0].titulo).toBe("Datos del cliente"),
      { timeout: 3000 },
    );
    expect(screen.getByRole("status")).toHaveTextContent("Cambios guardados");
  });

  it("no acepta un nombre de sección vacío", async () => {
    const { editor } = await abrir();
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Cambiar nombre de la sección «Datos»" }),
    );
    await userEvent.clear(screen.getByLabelText("Nombre de la sección"));
    await userEvent.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(screen.getByLabelText("Nombre de la sección")).toHaveAccessibleDescription(
      "Escribe el título de la sección.",
    );
  });

  it("abre el formulario de una pregunta nueva al final de la sección", async () => {
    const { editor, vista } = await abrir();
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Agregar pregunta a «Datos»" }),
    );
    const seccion = within(editor()).getByRole("region", { name: "1. Datos" });
    const form = within(seccion).getByRole("form", { name: "Nueva pregunta" });
    const tarjeta = within(seccion).getByText("Nombre");
    expect(tarjeta.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Teléfono");
    await userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));

    expect(within(seccion).queryByRole("form")).not.toBeInTheDocument();
    expect(within(seccion).getByText("Teléfono")).toBeInTheDocument();
    expect(within(vista()).getByLabelText(/^Teléfono/)).toBeInTheDocument();
  });

  it("abre la edición justo debajo de la pregunta y guarda los cambios", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Editar «Nombre»" }));
    const item = within(editor()).getByText("Nombre").closest("li")!;
    expect(within(item).getByRole("form", { name: "Editar pregunta" })).toBeInTheDocument();

    const texto = screen.getByLabelText("Texto de la pregunta");
    await userEvent.clear(texto);
    await userEvent.type(texto, "Nombre completo");
    await userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));
    expect(within(editor()).getByText("Nombre completo")).toBeInTheDocument();
  });

  it("muestra de qué depende una pregunta condicional", async () => {
    const { editor } = await abrir();
    expect(within(editor()).getByText("Se muestra si «¿Es PEP?» es «Sí»")).toBeInTheDocument();
  });

  it("al eliminar una pregunta avisa qué condiciones se quitaron", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «¿Es PEP?»" }));
    expect(window.confirm).toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("«Cargo público»");
    expect(within(editor()).queryByText(/Se muestra si/)).not.toBeInTheDocument();
  });

  it("lleva el foco al aviso y, al cerrarlo, a «Agregar pregunta» de esa sección", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «¿Es PEP?»" }));
    expect(screen.getByRole("alert")).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(
      within(editor()).getByRole("button", { name: "Agregar pregunta a «PEP»" }),
    ).toHaveFocus();
  });

  it("sin aviso, al eliminar una pregunta el foco va a «Agregar pregunta»", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «Nombre»" }));
    expect(
      within(editor()).getByRole("button", { name: "Agregar pregunta a «Datos»" }),
    ).toHaveFocus();
  });

  it("vuelve a llevar el foco al aviso si se repite el mismo aviso", async () => {
    const { editor } = await abrir();
    const subir = within(editor()).getByRole("button", { name: "Subir «Cargo público»" });
    await userEvent.click(subir);
    subir.focus();
    await userEvent.click(subir);
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("no elimina si el usuario no lo confirma", async () => {
    vi.mocked(window.confirm).mockReturnValue(false);
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «Nombre»" }));
    expect(within(editor()).getByText("Nombre")).toBeInTheDocument();
  });

  it("explica por qué no se puede mover una pregunta", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Subir «Cargo público»" }));
    expect(screen.getByRole("alert")).toHaveTextContent("No se puede mover");
    await userEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("agrega una sección nueva lista para ponerle nombre", async () => {
    const { editor } = await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Agregar sección" }));
    expect(within(editor()).getByRole("heading", { name: "3. Nueva sección" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre de la sección")).toHaveFocus();
  });

  it("elimina una sección después de confirmar", async () => {
    const { editor } = await abrir();
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Eliminar la sección «Datos»" }),
    );
    expect(within(editor()).queryByRole("heading", { name: /Datos/ })).not.toBeInTheDocument();
    expect(within(editor()).getByRole("heading", { name: "1. PEP" })).toBeInTheDocument();
  });

  it("cambia el nombre del formulario", async () => {
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Cambiar nombre del formulario" }));
    const campo = screen.getByLabelText("Nombre del formulario");
    await userEvent.clear(campo);
    await userEvent.type(campo, "KYC diciembre{Enter}");
    expect(screen.getByRole("heading", { level: 1, name: "KYC diciembre" })).toBeInTheDocument();
  });
});
