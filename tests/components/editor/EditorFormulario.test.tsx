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

/** Las secciones empiezan plegadas (salvo la primera): despliega una por su título. */
async function desplegar(titulo: string) {
  const boton = screen.getByRole("button", { name: new RegExp(`^${titulo}`), expanded: false });
  await userEvent.click(boton);
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => vi.restoreAllMocks());

describe("EditorFormulario", () => {
  it("muestra las secciones en el editor y en la vista previa", async () => {
    const { editor, vista } = await abrir();
    expect(within(editor()).getByRole("region", { name: "Datos" })).toBeInTheDocument();
    expect(within(editor()).getByRole("region", { name: "PEP" })).toBeInTheDocument();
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

    expect(within(editor()).getByRole("region", { name: "Datos del cliente" })).toBeInTheDocument();
    expect(
      within(vista()).getByRole("heading", { name: "1. Datos del cliente" }),
    ).toBeInTheDocument();
    await waitFor(
      async () => expect((await almacen.obtener("f1"))?.secciones[0].titulo).toBe("Datos del cliente"),
      { timeout: 3000 },
    );
    // (el arrastre agrega su propia región role="status" para anuncios)
    expect(screen.getByText("Cambios guardados")).toHaveAttribute("role", "status");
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

  it("las secciones se pliegan y despliegan; la primera empieza abierta", async () => {
    const { editor } = await abrir();
    expect(within(editor()).getByText("Nombre")).toBeVisible();
    expect(within(editor()).queryByText("¿Es PEP?")).not.toBeInTheDocument();
    await desplegar("PEP");
    expect(within(editor()).getByText("¿Es PEP?")).toBeVisible();
    expect(screen.getByRole("button", { name: /^PEP/, expanded: true })).toBeInTheDocument();
  });

  it("agrega una pregunta en una ventana, al final de la sección", async () => {
    const { editor, vista } = await abrir();
    const agregar = within(editor()).getByRole("button", { name: "Agregar pregunta a «Datos»" });
    await userEvent.click(agregar);
    const dialogo = screen.getByRole("dialog", { name: "Nueva pregunta" });
    expect(dialogo).toHaveAccessibleDescription("Sección: Datos");
    expect(within(dialogo).getByLabelText("Texto de la pregunta")).toHaveFocus();

    await userEvent.type(screen.getByLabelText("Texto de la pregunta"), "Teléfono");
    await userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const seccion = within(editor()).getByRole("region", { name: "Datos" });
    const textos = within(seccion).getAllByRole("listitem").map((li) => li.querySelector("p")?.textContent);
    expect(textos).toEqual(["Nombre", "Teléfono"]);
    expect(within(vista()).getByLabelText(/^Teléfono/)).toBeInTheDocument();
    expect(within(editor()).getByRole("button", { name: "Editar «Teléfono»" })).toHaveFocus();
  });

  it("Escape cierra la ventana sin guardar y devuelve el foco", async () => {
    const { editor } = await abrir();
    const agregar = within(editor()).getByRole("button", { name: "Agregar pregunta a «Datos»" });
    await userEvent.click(agregar);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(agregar).toHaveFocus();
  });

  it("edita una pregunta en una ventana y guarda los cambios", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Editar «Nombre»" }));
    expect(screen.getByRole("dialog", { name: "Editar pregunta" })).toHaveAccessibleDescription(
      "Sección: Datos",
    );

    const texto = screen.getByLabelText("Texto de la pregunta");
    await userEvent.clear(texto);
    await userEvent.type(texto, "Nombre completo");
    await userEvent.click(screen.getByRole("button", { name: "Guardar pregunta" }));
    expect(within(editor()).getByText("Nombre completo")).toBeInTheDocument();
  });

  it("muestra de qué depende una pregunta condicional", async () => {
    const { editor } = await abrir();
    await desplegar("PEP");
    expect(within(editor()).getByText("Se muestra si «¿Es PEP?» es «Sí»")).toBeInTheDocument();
  });

  it("al eliminar una pregunta avisa en una ventana qué condiciones se quitaron", async () => {
    const { editor } = await abrir();
    await desplegar("PEP");
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «¿Es PEP?»" }));
    const ventana = screen.getByRole("alertdialog", { name: "Revisa este cambio" });
    expect(ventana).toHaveAccessibleDescription(/ahora se muestran siempre.*«Cargo público»/);
    expect(within(editor()).queryByText(/Se muestra si/)).not.toBeInTheDocument();
  });

  it("lleva el foco a la ventana del aviso y, al cerrarla, a «Agregar pregunta» de esa sección", async () => {
    const { editor } = await abrir();
    await desplegar("PEP");
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «¿Es PEP?»" }));
    expect(screen.getByRole("button", { name: "Entendido" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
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

  it("vuelve a mostrar la ventana si se repite el mismo aviso", async () => {
    const { editor } = await abrir();
    await desplegar("PEP");
    const subir = within(editor()).getByRole("button", { name: "Subir «Cargo público»" });
    await userEvent.click(subir);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(subir).toHaveFocus();
    await userEvent.click(subir);
    expect(screen.getByRole("alertdialog", { name: "No se puede hacer este cambio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entendido" })).toHaveFocus();
  });

  it("pregunta en una ventana propia antes de eliminar una sección con preguntas", async () => {
    const { editor } = await abrir();
    const boton = within(editor()).getByRole("button", { name: "Eliminar sección «Datos»" });
    await userEvent.click(boton);
    const ventana = screen.getByRole("alertdialog", { name: "¿Eliminar la sección «Datos»?" });
    expect(ventana).toHaveTextContent("También se eliminará su pregunta.");
    expect(ventana).toHaveTextContent("puedes recuperarla con «Deshacer»");
    await userEvent.click(within(ventana).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(boton).toHaveFocus();
    expect(within(editor()).getByRole("region", { name: "Datos" })).toBeInTheDocument();
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it("avisa qué preguntas de otras secciones dejarán de depender de la sección", async () => {
    const f = fixture();
    f.secciones.push({
      id: "s3",
      titulo: "Más datos",
      preguntas: [
        {
          id: "entidad",
          texto: "Entidad pública",
          tipo: "texto_corto",
          obligatoria: false,
          condicion: { preguntaId: "pep", valorEsperado: "Sí" },
        },
      ],
    });
    const { editor } = await abrir(f);
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar sección «PEP»" }));
    const ventana = screen.getByRole("alertdialog", { name: "¿Eliminar la sección «PEP»?" });
    expect(ventana).toHaveTextContent("También se eliminarán sus 2 preguntas.");
    expect(ventana).toHaveTextContent(
      "Esta pregunta de otra sección depende de ella y pasará a mostrarse siempre: «Entidad pública».",
    );
  });

  it("explica por qué no se puede mover una pregunta", async () => {
    const { editor } = await abrir();
    await desplegar("PEP");
    await userEvent.click(within(editor()).getByRole("button", { name: "Subir «Cargo público»" }));
    const ventana = screen.getByRole("alertdialog", { name: "No se puede hacer este cambio" });
    expect(ventana).toHaveTextContent("tiene que ir después de esa pregunta");
    // No cambió nada: no hay nada que deshacer.
    expect(within(ventana).queryByRole("button", { name: /Deshacer/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("agrega una sección nueva lista para ponerle nombre", async () => {
    const { editor } = await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Agregar sección" }));
    expect(within(editor()).getByRole("region", { name: "Nueva sección" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre de la sección")).toHaveFocus();
  });

  it("elimina una sección después de confirmar", async () => {
    const { editor } = await abrir();
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Eliminar sección «Datos»" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Eliminar sección" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Agregar sección" })).toHaveFocus();
    expect(within(editor()).queryByRole("region", { name: "Datos" })).not.toBeInTheDocument();
    expect(within(editor()).getByRole("region", { name: "PEP" })).toBeInTheDocument();
  });

  it("cambia el nombre del formulario", async () => {
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Cambiar nombre del formulario" }));
    const campo = screen.getByLabelText("Nombre del formulario");
    await userEvent.clear(campo);
    await userEvent.type(campo, "KYC diciembre{Enter}");
    expect(screen.getByRole("heading", { level: 1, name: "KYC diciembre" })).toBeInTheDocument();
  });

  it("cada sección y pregunta tiene un asa para arrastrar, usable con teclado", async () => {
    const { editor } = await abrir();
    const asaSeccion = within(editor()).getByRole("button", { name: "Mover sección «Datos»" });
    const asaPregunta = within(editor()).getByRole("button", { name: "Mover «Nombre»" });
    for (const asa of [asaSeccion, asaPregunta]) {
      expect(asa).toHaveAttribute("aria-roledescription", "elemento que se puede mover");
      // Las instrucciones se montan justo después del primer render.
      await waitFor(() => expect(asa).toHaveAccessibleDescription(/barra espaciadora/));
    }
  });

  it("si el elemento movido queda al final, el foco pasa a la otra flecha", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Bajar la sección «Datos»" }));
    expect(within(editor()).getByRole("button", { name: "Subir la sección «Datos»" })).toHaveFocus();
  });

  it("el botón Descargar abre la ventana de descarga", async () => {
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Descargar" }));
    expect(screen.getByRole("dialog", { name: "Descargar formulario" })).toBeInTheDocument();
    expect(screen.getByText("Plantilla: KYC de prueba")).toBeInTheDocument();
  });
});

describe("EditorFormulario: deshacer y menos confirmaciones", () => {
  it("elimina una pregunta sin preguntar y ofrece deshacerlo", async () => {
    const { editor, almacen } = await abrir();
    const deshacer = screen.getByRole("button", { name: "Deshacer" });
    expect(deshacer).toBeDisabled();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «Nombre»" }));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(within(editor()).queryByText("Nombre")).not.toBeInTheDocument();
    expect(screen.getByText("Se eliminó la pregunta «Nombre».")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Deshacer la eliminación" }));
    expect(within(editor()).getByText("Nombre")).toBeInTheDocument();
    expect(screen.queryByText("Se eliminó la pregunta «Nombre».")).toBeNull();
    await waitFor(async () =>
      expect((await almacen.obtener("f1"))?.secciones[0].preguntas).toHaveLength(1),
    );

    await userEvent.click(screen.getByRole("button", { name: "Rehacer" }));
    expect(within(editor()).queryByText("Nombre")).not.toBeInTheDocument();
  });

  it("deshace cualquier cambio con el botón Deshacer del encabezado", async () => {
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Cambiar nombre del formulario" }));
    const campo = screen.getByLabelText("Nombre del formulario");
    await userEvent.clear(campo);
    await userEvent.type(campo, "Otro nombre{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(screen.getByRole("heading", { level: 1, name: "KYC de prueba" })).toBeInTheDocument();
  });

  it("Ctrl+Z deshace y Ctrl+Y rehace cuando no se está escribiendo en un campo", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «Nombre»" }));
    await userEvent.keyboard("{Control>}z{/Control}");
    expect(within(editor()).getByText("Nombre")).toBeInTheDocument();
    await userEvent.keyboard("{Control>}y{/Control}");
    expect(within(editor()).queryByText("Nombre")).not.toBeInTheDocument();
  });

  it("no pregunta antes de eliminar una sección vacía", async () => {
    const { editor } = await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Agregar sección" }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Eliminar sección «Nueva sección»" }),
    );
    expect(window.confirm).not.toHaveBeenCalled();
    expect(within(editor()).queryByRole("region", { name: "Nueva sección" })).toBeNull();
  });
});

describe("EditorFormulario: ocultar secciones", () => {
  it("oculta una sección sin eliminarla y la vuelve a mostrar", async () => {
    const { editor, vista, almacen } = await abrir();
    await userEvent.click(
      within(editor()).getByRole("button", { name: "Ocultar sección «Datos»" }),
    );
    const seccion = within(editor()).getByRole("region", { name: /Datos/ });
    expect(within(seccion).getByText("Oculta")).toBeInTheDocument();
    expect(within(vista()).queryByRole("heading", { name: /Datos/ })).toBeNull();
    expect(within(vista()).getByRole("heading", { name: "1. PEP" })).toBeInTheDocument();
    await waitFor(async () =>
      expect((await almacen.obtener("f1"))?.secciones[0].oculta).toBe(true),
    );

    const mostrar = within(editor()).getByRole("button", { name: "Mostrar sección «Datos»" });
    expect(mostrar).toHaveFocus();
    await userEvent.click(mostrar);
    expect(within(vista()).getByRole("heading", { name: "1. Datos" })).toBeInTheDocument();
  });

  it("si otras preguntas dependen de la sección, avisa en una ventana y se puede deshacer", async () => {
    const f = fixture();
    f.secciones.push({
      id: "s3",
      titulo: "Más datos",
      preguntas: [
        {
          id: "entidad",
          texto: "Entidad pública",
          tipo: "texto_corto",
          obligatoria: false,
          condicion: { preguntaId: "pep", valorEsperado: "Sí" },
        },
      ],
    });
    const { editor, vista } = await abrir(f);
    await userEvent.click(within(editor()).getByRole("button", { name: "Ocultar sección «PEP»" }));
    const ventana = screen.getByRole("alertdialog", { name: "Revisa este cambio" });
    expect(ventana).toHaveTextContent("La sección «PEP» quedó oculta");
    expect(ventana).toHaveTextContent("«Entidad pública»");
    await userEvent.click(within(ventana).getByRole("button", { name: "Deshacer este cambio" }));
    expect(within(vista()).getByRole("heading", { name: "2. PEP" })).toBeInTheDocument();
  });
});


describe("EditorFormulario: deshacer junto al aviso", () => {
  it("si al eliminar se quitaron condiciones, el aviso también ofrece deshacer", async () => {
    const { editor } = await abrir();
    await desplegar("PEP");
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «¿Es PEP?»" }));
    await userEvent.click(screen.getByRole("button", { name: "Deshacer este cambio" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(within(editor()).getByText("¿Es PEP?")).toBeInTheDocument();
    expect(within(editor()).getByText("Se muestra si «¿Es PEP?» es «Sí»")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rehacer" })).toHaveFocus();
  });
});

describe("EditorFormulario: recorrido guiado", () => {
  it("la primera vez arranca solo cuando el formulario ya cargó", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(fixture());
    render(<EditorFormulario id="f1" almacen={almacen} recorridoInicial />);
    const ventana = await screen.findByRole("dialog", { name: "Así funciona el editor" });
    await userEvent.click(within(ventana).getByRole("button", { name: "Saltar recorrido" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("«Ver recorrido» recorre las partes del editor y vuelve al botón", async () => {
    await abrir();
    const boton = screen.getByRole("button", { name: "Ver recorrido" });
    await userEvent.click(boton);
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("dialog", { name: "Nombre y guardado" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("dialog", { name: "Secciones" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(boton).toHaveFocus();
  });

  it("con el recorrido abierto, Ctrl+Z no cambia el formulario", async () => {
    const { editor } = await abrir();
    await userEvent.click(within(editor()).getByRole("button", { name: "Eliminar «Nombre»" }));
    await userEvent.click(screen.getByRole("button", { name: "Ver recorrido" }));
    await userEvent.keyboard("{Control>}z{/Control}");
    expect(within(editor()).queryByText("Nombre")).toBeNull();
  });
});
