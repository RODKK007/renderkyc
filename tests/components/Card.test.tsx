import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "@/components/ui";

describe("Card", () => {
  it("muestra el título como encabezado y el contenido", () => {
    render(
      <Card titulo="Datos personales">
        <p>Contenido de la sección</p>
      </Card>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Datos personales" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Contenido de la sección")).toBeInTheDocument();
  });

  it("funciona sin título", () => {
    render(
      <Card>
        <p>Solo contenido</p>
      </Card>,
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("Solo contenido")).toBeInTheDocument();
  });
});
