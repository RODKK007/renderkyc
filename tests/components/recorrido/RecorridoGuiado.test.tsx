import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { RecorridoGuiado } from "@/components/recorrido/RecorridoGuiado";
import type { PasoRecorrido } from "@/lib/recorrido/pasos";

const PASOS: PasoRecorrido[] = [
  { titulo: "Bienvenida", texto: "Un recorrido corto." },
  { destino: "crear", titulo: "Crear", texto: "Aquí se crea." },
  { destino: "no-existe", titulo: "Fantasma", texto: "No debería salir." },
  { destino: "descargar", titulo: "Descargar", texto: "Aquí se descarga." },
];

function Pagina({ alCerrar = vi.fn() }: { alCerrar?: () => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button data-recorrido="crear">Crear nuevo</button>
      <button data-recorrido="descargar">Descargar</button>
      <button onClick={() => setAbierto(true)}>Ver recorrido</button>
      {abierto && (
        <RecorridoGuiado
          titulo="Recorrido de prueba"
          pasos={PASOS}
          alCerrar={() => {
            alCerrar();
            setAbierto(false);
          }}
        />
      )}
    </>
  );
}

async function abrir() {
  const alCerrar = vi.fn();
  render(<Pagina alCerrar={alCerrar} />);
  await userEvent.click(screen.getByRole("button", { name: "Ver recorrido" }));
  return { alCerrar };
}

describe("RecorridoGuiado", () => {
  it("muestra el primer paso con su número y el foco en Siguiente", async () => {
    await abrir();
    const ventana = screen.getByRole("dialog", { name: "Bienvenida" });
    expect(ventana).toHaveAccessibleDescription("Un recorrido corto.");
    expect(ventana).toHaveTextContent("Paso 1 de 3");
    expect(screen.getByRole("button", { name: "Siguiente" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Anterior" })).toBeNull();
  });

  it("avanza y retrocede, y se salta los pasos cuyo elemento no está", async () => {
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("dialog", { name: "Crear" })).toHaveTextContent("Paso 2 de 3");
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("dialog", { name: "Descargar" })).toHaveTextContent("Paso 3 de 3");
    expect(screen.queryByText("Fantasma")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByRole("dialog", { name: "Crear" })).toBeInTheDocument();
  });

  it("marca el elemento del paso para resaltarlo", async () => {
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("button", { name: "Crear nuevo" })).toHaveAttribute(
      "data-recorrido-activo",
    );
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("button", { name: "Crear nuevo" })).not.toHaveAttribute(
      "data-recorrido-activo",
    );
  });

  it("en el último paso termina y devuelve el foco al botón que lo abrió", async () => {
    const { alCerrar } = await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    await userEvent.click(screen.getByRole("button", { name: "Terminar" }));
    expect(alCerrar).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Ver recorrido" })).toHaveFocus();
  });

  it("se puede saltar en cualquier momento, también con Escape", async () => {
    const { alCerrar } = await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Saltar recorrido" }));
    expect(alCerrar).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Ver recorrido" }));
    await userEvent.keyboard("{Escape}");
    expect(alCerrar).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("en el celular sube el elemento justo debajo de la barra fija, para que la tarjeta no lo tape", async () => {
    const rect = (top: number, height: number) =>
      ({ top, left: 16, width: 200, height, bottom: top + height, right: 216 }) as DOMRect;
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(390);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(640);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(358);
    // Una página larga, que se puede desplazar.
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(2000);
    const desplazar = vi.fn();
    Element.prototype.scrollIntoView = desplazar;

    function Celular() {
      const [abierto, setAbierto] = useState(false);
      return (
        <>
          <header style={{ position: "sticky", top: 0 }}>
            <button onClick={() => setAbierto(true)}>Ver recorrido</button>
          </header>
          <button data-recorrido="crear">Crear nuevo</button>
          {abierto && (
            <RecorridoGuiado titulo="Prueba" pasos={PASOS} alCerrar={() => setAbierto(false)} />
          )}
        </>
      );
    }
    render(<Celular />);
    vi.spyOn(document.querySelector("header")!, "getBoundingClientRect").mockReturnValue(
      rect(0, 185),
    );
    const crear = screen.getByRole("button", { name: "Crear nuevo" });
    vi.spyOn(crear, "getBoundingClientRect").mockReturnValue(rect(500, 44));

    try {
      await userEvent.click(screen.getByRole("button", { name: "Ver recorrido" }));
      await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
      expect(desplazar).toHaveBeenLastCalledWith(expect.objectContaining({ block: "start" }));
      // Barra (185) + margen (16) + aire alrededor del resaltado (8).
      expect(crear.style.scrollMarginTop).toBe("209px");
      await userEvent.keyboard("{Escape}");
      expect(crear.style.scrollMarginTop).toBe("");
    } finally {
      vi.restoreAllMocks();
      // @ts-expect-error jsdom no lo trae; se quita lo simulado.
      delete Element.prototype.scrollIntoView;
    }
  });
});
