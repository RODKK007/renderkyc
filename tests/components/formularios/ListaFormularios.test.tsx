import { render, screen, waitFor, within } from "@testing-library/react";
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

  it("crea un formulario de persona natural, lo guarda y lo abre", async () => {
    const almacen = crearAlmacenNavegador();
    render(<ListaFormularios almacen={almacen} />);
    await userEvent.click(await screen.findByRole("button", { name: "Crear nuevo formulario" }));
    const dialogo = screen.getByRole("dialog", { name: "Crear nuevo formulario" });
    await userEvent.click(within(dialogo).getByRole("button", { name: "Persona natural" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    const [guardado] = await almacen.listar();
    expect(guardado.tipoPersona).toBe("natural");
    expect(push).toHaveBeenCalledWith(`/formularios/${guardado.id}`);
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

  it("elimina un formulario solo después de confirmar", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(crearFormularioJuridica());
    render(<ListaFormularios almacen={almacen} />);
    const eliminar = await screen.findByRole("button", {
      name: "Eliminar «KYC persona jurídica»",
    });

    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await userEvent.click(eliminar);
    expect(await almacen.listar()).toHaveLength(1);

    await userEvent.click(eliminar);
    expect(await screen.findByText("Todavía no tienes formularios")).toBeInTheDocument();
    expect(await almacen.listar()).toHaveLength(0);
  });
});

describe("ListaFormularios con errores", () => {
  it("avisa si no se pudo eliminar", async () => {
    const almacen = crearAlmacenNavegador();
    await almacen.guardar(crearFormularioJuridica());
    almacen.eliminar = vi.fn().mockRejectedValue(new Error("sin espacio"));
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<ListaFormularios almacen={almacen} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Eliminar «KYC persona jurídica»" }),
    );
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
