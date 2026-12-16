import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ListaFormularios } from "@/components/formularios/ListaFormularios";
import { crearAlmacenNavegador } from "@/lib/almacen/formularios";
import { exportarPlantilla, MAX_BYTES_PLANTILLA } from "@/lib/export/json";
import { crearFormularioJuridica } from "@/lib/template/default-kyc";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  localStorage.clear();
  push.mockReset();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => vi.restoreAllMocks());

describe("ListaFormularios", () => {
  it("muestra un mensaje cuando no hay formularios", async () => {
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    expect(await screen.findByText("Todavía no tienes formularios")).toBeInTheDocument();
  });

  it("lista los formularios guardados con enlace para editar", async () => {
    const almacen = crearAlmacenNavegador();
    const f = crearFormularioJuridica();
    await almacen.guardar(f);
    render(<ListaFormularios almacen={almacen} />);
    expect(await screen.findByRole("heading", { name: "KYC persona jurídica" })).toBeInTheDocument();
    const tarjeta = screen.getByRole("listitem");
    expect(within(tarjeta).getByText("Persona jurídica")).toBeInTheDocument();
    expect(within(tarjeta).getByText(/^Editado /)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar «KYC persona jurídica»" })).toHaveAttribute(
      "href",
      `/formularios/${f.id}`,
    );
    expect(
      screen.getByRole("link", { name: "Vista previa de «KYC persona jurídica»" }),
    ).toHaveAttribute("href", `/formularios/${f.id}/vista-previa`);
  });

  it("elimina un formulario solo después de confirmar en una ventana propia", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(crearFormularioJuridica());
    render(<ListaFormularios almacen={almacen} />);
    const eliminar = await screen.findByRole("button", {
      name: "Eliminar «KYC persona jurídica»",
    });

    await userEvent.click(eliminar);
    const ventana = screen.getByRole("alertdialog", {
      name: "¿Eliminar el formulario «KYC persona jurídica»?",
    });
    expect(ventana).toHaveTextContent("Esto no se puede deshacer.");
    expect(ventana).toHaveTextContent("«Copia de la plantilla»");
    expect(within(ventana).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await userEvent.click(within(ventana).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(eliminar).toHaveFocus();
    expect(await almacen.listar()).toHaveLength(1);

    await userEvent.click(eliminar);
    await userEvent.click(screen.getByRole("button", { name: "Eliminar formulario" }));
    expect(await screen.findByText("Todavía no tienes formularios")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Crear nuevo formulario" })).toHaveFocus();
    expect(await almacen.listar()).toHaveLength(0);
    expect(window.confirm).not.toHaveBeenCalled();
  });
});

describe("ListaFormularios con errores", () => {
  it("avisa si no se pudo eliminar", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(crearFormularioJuridica());
    almacen.eliminar = vi.fn().mockRejectedValue(new Error("sin espacio"));
    render(<ListaFormularios almacen={almacen} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Eliminar «KYC persona jurídica»" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Eliminar formulario" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo eliminar el formulario. Inténtalo de nuevo.",
    );
  });

  it("cada tarjeta tiene un botón para descargar el formulario", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(crearFormularioJuridica());
    render(<ListaFormularios almacen={almacen} />);
    await userEvent.click(await screen.findByRole("button", { name: "Descargar «KYC persona jurídica»" }));
    expect(screen.getByRole("dialog", { name: "Descargar formulario" })).toBeInTheDocument();
  });
});

describe("ListaFormularios: dónde se guardan", () => {
  it("dice que los formularios se guardan en la cuenta, no en el navegador", async () => {
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    expect(await screen.findByText(/se guardan en tu cuenta/)).toBeInTheDocument();
    expect(screen.queryByText(/solo en este navegador/)).toBeNull();
  });
});

describe("ListaFormularios: cargar plantilla", () => {
  const archivo = (contenido: string, nombre = "kyc.plantilla.json") =>
    new File([contenido], nombre, { type: "application/json" });

  it("carga una copia de la plantilla, la guarda y la abre en el editor", async () => {
    const almacen = crearAlmacenNavegador();
    const original = { ...crearFormularioJuridica(), titulo: "KYC jurídica - dic 2026" };
    render(<ListaFormularios almacen={almacen} />);
    const boton = await screen.findByRole("button", { name: "Cargar plantilla" });
    const entrada = screen.getByLabelText("Elegir el archivo de la plantilla");
    expect(entrada).toHaveAttribute("accept", ".json,application/json");
    await userEvent.click(boton);
    await userEvent.upload(entrada, archivo(exportarPlantilla(original)));
    await waitFor(() => expect(push).toHaveBeenCalled());
    const [cargado] = await almacen.listar();
    expect(cargado.titulo).toBe("KYC jurídica - dic 2026");
    expect(cargado.id).not.toBe(original.id);
    expect(push).toHaveBeenCalledWith(`/formularios/${cargado.id}`);
  });

  it("si el archivo no sirve, lo dice con claridad y no guarda nada", async () => {
    const almacen = crearAlmacenNavegador();
    render(<ListaFormularios almacen={almacen} />);
    await screen.findByRole("button", { name: "Cargar plantilla" });
    await userEvent.upload(
      screen.getByLabelText("Elegir el archivo de la plantilla"),
      archivo("hola", "notas.json"),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo cargar «notas.json»: El archivo no es una plantilla de RenderKYC.",
    );
    expect(await almacen.listar()).toEqual([]);
    expect(push).not.toHaveBeenCalled();
  });
});

describe("ListaFormularios: archivos grandes y lista vacía", () => {
  it("no lee un archivo demasiado grande", async () => {
    const grande = new File(["x"], "enorme.json", { type: "application/json" });
    Object.defineProperty(grande, "size", { value: MAX_BYTES_PLANTILLA + 1 });
    const leer = vi.spyOn(grande, "text");
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    await screen.findByRole("button", { name: "Cargar plantilla" });
    await userEvent.upload(screen.getByLabelText("Elegir el archivo de la plantilla"), grande);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo cargar «enorme.json»: El archivo es demasiado grande para ser una plantilla.",
    );
    expect(leer).not.toHaveBeenCalled();
  });

  it("la lista vacía menciona también «Cargar plantilla»", async () => {
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    expect(await screen.findByText(/«Cargar plantilla»/)).toBeInTheDocument();
  });
});

describe("ListaFormularios: crear un formulario", () => {
  async function abrirCrear() {
    await userEvent.click(await screen.findByRole("button", { name: "Crear nuevo formulario" }));
    return screen.getByRole("dialog", { name: "Crear nuevo formulario" });
  }

  it("primero pregunta si se parte de una plantilla o de un formulario en blanco", async () => {
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    const dialogo = await abrirCrear();
    expect(within(dialogo).getByText("¿Cómo quieres empezar?")).toBeInTheDocument();
    const opciones = within(dialogo)
      .getAllByRole("button")
      .filter((b) => b.getAttribute("aria-label") !== "Cerrar");
    // El formulario en blanco va primero.
    expect(opciones.map((b) => within(b).getByText(/^(Plantilla|Formulario)/).textContent)).toEqual([
      "Formulario en blanco",
      "Plantilla de persona natural",
      "Plantilla de persona jurídica",
    ]);
    for (const b of opciones) expect(b).toBeEnabled();
  });

  it("justo después de elegir pide el nombre, con uno sugerido", async () => {
    const almacen = crearAlmacenNavegador();
    render(<ListaFormularios almacen={almacen} />);
    const dialogo = await abrirCrear();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Plantilla de persona natural" }));
    const nombre = within(dialogo).getByLabelText("Nombre del formulario");
    expect(nombre).toHaveValue("KYC persona natural");
    expect(nombre).toHaveFocus();
    expect(await almacen.listar()).toEqual([]);

    await userEvent.clear(nombre);
    await userEvent.type(nombre, "Clientes nuevos 2027");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    const [guardado] = await almacen.listar();
    expect(guardado).toMatchObject({ titulo: "Clientes nuevos 2027", tipoPersona: "natural" });
    expect(guardado.secciones).toHaveLength(6);
    expect(push).toHaveBeenCalledWith(`/formularios/${guardado.id}`);
  });

  it("el formulario en blanco pide el tipo de cliente y se crea sin secciones", async () => {
    const almacen = crearAlmacenNavegador();
    render(<ListaFormularios almacen={almacen} />);
    const dialogo = await abrirCrear();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Formulario en blanco" }));
    await userEvent.type(within(dialogo).getByLabelText("Nombre del formulario"), "Fideicomisos");
    await userEvent.click(within(dialogo).getByRole("radio", { name: "Persona jurídica" }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    const [guardado] = await almacen.listar();
    expect(guardado).toMatchObject({ titulo: "Fideicomisos", tipoPersona: "juridica", secciones: [] });
  });

  it("no crea nada si el nombre está vacío, y se puede volver a elegir", async () => {
    const almacen = crearAlmacenNavegador();
    render(<ListaFormularios almacen={almacen} />);
    const dialogo = await abrirCrear();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Formulario en blanco" }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
    expect(within(dialogo).getByLabelText("Nombre del formulario")).toHaveAccessibleDescription(
      "Escribe el nombre del formulario.",
    );
    expect(await almacen.listar()).toEqual([]);
    await userEvent.click(within(dialogo).getByRole("button", { name: "Volver" }));
    expect(within(dialogo).getByText("¿Cómo quieres empezar?")).toBeInTheDocument();
  });

  it("después de crear uno se puede crear otro sin recargar la página", async () => {
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    let dialogo = await abrirCrear();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Plantilla de persona jurídica" }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    // La página puede quedar guardada al volver atrás: debe seguir usable.
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    dialogo = await abrirCrear();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Plantilla de persona natural" }));
    const crear = within(dialogo).getByRole("button", { name: "Crear formulario" });
    expect(crear).toBeEnabled();
    await userEvent.click(crear);
    await waitFor(() => expect(push).toHaveBeenCalledTimes(2));
  });

  it("si no se puede guardar, lo dice dentro de la ventana y deja reintentar", async () => {
    const almacen = crearAlmacenNavegador();
    const guardar = almacen.guardar;
    almacen.guardar = vi.fn().mockRejectedValueOnce(new Error("sin red")).mockImplementation(guardar);
    render(<ListaFormularios almacen={almacen} />);
    const dialogo = await abrirCrear();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Plantilla de persona natural" }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
    expect(await within(dialogo).findByRole("alert")).toHaveTextContent(
      "No se pudo crear el formulario. Revisa tu conexión a internet e inténtalo de nuevo.",
    );
    const crear = within(dialogo).getByRole("button", { name: "Crear formulario" });
    expect(crear).toBeEnabled();
    await userEvent.click(crear);
    await waitFor(() => expect(push).toHaveBeenCalled());
  });

  it("si guardar se queda esperando, avisa con claridad en vez de quedarse bloqueado", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const almacen = crearAlmacenNavegador();
      almacen.guardar = vi.fn(() => new Promise<void>(() => {}));
      render(<ListaFormularios almacen={almacen} />);
      await usuario.click(await screen.findByRole("button", { name: "Crear nuevo formulario" }));
      const dialogo = screen.getByRole("dialog", { name: "Crear nuevo formulario" });
      await usuario.click(within(dialogo).getByRole("button", { name: "Plantilla de persona natural" }));
      await usuario.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
      expect(within(dialogo).getByRole("button", { name: "Creando…" })).toBeDisabled();
      await act(() => vi.advanceTimersByTimeAsync(20_000));
      expect(within(dialogo).getByRole("alert")).toHaveTextContent(
        "Crear el formulario está tardando más de lo normal.",
      );
      expect(within(dialogo).getByRole("button", { name: "Crear formulario" })).toBeEnabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("si guardar termina tarde con la ventana abierta, abre el formulario; reintentar no lo duplica", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const almacen = crearAlmacenNavegador();
      const real = almacen.guardar;
      let terminar = () => {};
      const guardados: string[] = [];
      almacen.guardar = vi.fn((f) => {
        guardados.push(f.id);
        return new Promise<void>((ok) => {
          terminar = () => void real(f).then(ok);
        });
      });
      render(<ListaFormularios almacen={almacen} />);
      await usuario.click(await screen.findByRole("button", { name: "Crear nuevo formulario" }));
      const dialogo = screen.getByRole("dialog", { name: "Crear nuevo formulario" });
      await usuario.click(within(dialogo).getByRole("button", { name: "Plantilla de persona natural" }));
      await usuario.click(within(dialogo).getByRole("button", { name: "Crear formulario" }));
      await act(() => vi.advanceTimersByTimeAsync(20_000));
      const crear = within(dialogo).getByRole("button", { name: "Crear formulario" });
      expect(crear).toHaveFocus();
      await usuario.click(crear);
      expect(new Set(guardados).size).toBe(1);
      await act(async () => terminar());
      await waitFor(() => expect(push).toHaveBeenCalledWith(`/formularios/${guardados[0]}`));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("ListaFormularios: recorrido guiado", () => {
  it("la primera vez arranca solo y, al saltarlo, no vuelve a salir", async () => {
    const { unmount } = render(
      <ListaFormularios almacen={crearAlmacenNavegador()} recorridoInicial />,
    );
    const ventana = await screen.findByRole("dialog", {
      name: "Te damos la bienvenida a RenderKYC",
    });
    expect(ventana).toHaveTextContent("Paso 1 de");
    await userEvent.click(within(ventana).getByRole("button", { name: "Saltar recorrido" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    unmount();

    render(<ListaFormularios almacen={crearAlmacenNavegador()} recorridoInicial />);
    await screen.findByText("Todavía no tienes formularios");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("si se sale de la página con el recorrido abierto, no vuelve a salir solo", async () => {
    const { unmount } = render(
      <ListaFormularios almacen={crearAlmacenNavegador()} recorridoInicial />,
    );
    await screen.findByRole("dialog", { name: "Te damos la bienvenida a RenderKYC" });
    // Recargar, cerrar la pestaña o irse a otra página, sin tocar «Saltar».
    unmount();

    render(<ListaFormularios almacen={crearAlmacenNavegador()} recorridoInicial />);
    await screen.findByText("Todavía no tienes formularios");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("se puede volver a ver con «Ver recorrido»", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(crearFormularioJuridica());
    render(<ListaFormularios almacen={almacen} />);
    await screen.findByRole("heading", { name: "KYC persona jurídica" });
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Ver recorrido" }));
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(
      screen.getByRole("button", { name: "Crear nuevo formulario" }),
    ).toHaveAttribute("data-recorrido-activo");
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("dialog", { name: "Tus formularios" })).toBeInTheDocument();
  });

  it("sin formularios guardados no muestra el paso de las tarjetas", async () => {
    render(<ListaFormularios almacen={crearAlmacenNavegador()} />);
    await screen.findByText("Todavía no tienes formularios");
    await userEvent.click(screen.getByRole("button", { name: "Ver recorrido" }));
    for (let i = 0; i < 6 && screen.queryByRole("button", { name: "Siguiente" }); i++) {
      expect(screen.queryByRole("dialog", { name: "Tus formularios" })).toBeNull();
      await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    }
    expect(screen.queryByRole("dialog", { name: "Tus formularios" })).toBeNull();
  });
});
