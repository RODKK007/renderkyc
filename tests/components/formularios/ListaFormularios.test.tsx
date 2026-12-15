import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ListaFormularios } from "@/components/formularios/ListaFormularios";
import { crearAlmacenNavegador } from "@/lib/almacen/formularios";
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
