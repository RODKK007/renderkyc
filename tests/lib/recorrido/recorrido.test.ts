import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PASOS_EDITOR,
  PASOS_FORMULARIOS,
  type PasoRecorrido,
} from "@/lib/recorrido/pasos";
import { planDesplazamiento, posicionarTarjeta } from "@/lib/recorrido/posicion";
import { marcarRecorridoVisto, recorridoVisto } from "@/lib/recorrido/visto";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("recorrido visto", () => {
  it("empieza sin ver y se recuerda por recorrido", () => {
    expect(recorridoVisto("editor")).toBe(false);
    marcarRecorridoVisto("editor");
    expect(recorridoVisto("editor")).toBe(true);
    expect(recorridoVisto("formularios")).toBe(false);
  });

  it("si el navegador no deja guardar, no insiste ni falla", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(recorridoVisto("editor")).toBe(true);
    expect(() => marcarRecorridoVisto("editor")).not.toThrow();
  });
});

describe("pasos de los recorridos", () => {
  const todos: [string, PasoRecorrido[]][] = [
    ["formularios", PASOS_FORMULARIOS],
    ["editor", PASOS_EDITOR],
  ];

  it.each(todos)("el recorrido %s tiene pasos con título y texto", (_, pasos) => {
    expect(pasos.length).toBeGreaterThanOrEqual(4);
    for (const p of pasos) {
      expect(p.titulo.trim()).not.toBe("");
      expect(p.texto.trim()).not.toBe("");
    }
  });

  it.each(todos)("el recorrido %s no repite destinos", (_, pasos) => {
    const destinos = pasos.flatMap((p) => (p.destino ? [p.destino] : []));
    expect(new Set(destinos).size).toBe(destinos.length);
  });

  it.each(todos)("el recorrido %s habla en palabras cotidianas", (_, pasos) => {
    const texto = pasos.map((p) => `${p.titulo} ${p.texto}`).join(" ");
    expect(texto).not.toMatch(/json|esquema|schema/i);
  });
});

describe("posicionarTarjeta", () => {
  const ventana = { ancho: 1200, alto: 800 };
  const tarjeta = { ancho: 360, alto: 200 };

  it("sin elemento que señalar, va al centro", () => {
    expect(posicionarTarjeta(null, tarjeta, ventana)).toEqual({
      top: 300,
      left: 420,
      lado: "centro",
    });
  });

  it("va debajo del elemento si cabe", () => {
    const r = posicionarTarjeta({ top: 100, left: 500, width: 200, height: 50 }, tarjeta, ventana);
    expect(r).toEqual({ top: 162, left: 420, lado: "abajo" });
  });

  it("va arriba si abajo no cabe", () => {
    const r = posicionarTarjeta({ top: 600, left: 500, width: 200, height: 50 }, tarjeta, ventana);
    expect(r).toEqual({ top: 388, left: 420, lado: "arriba" });
  });

  it("no se sale por los lados de la ventana", () => {
    expect(
      posicionarTarjeta({ top: 100, left: 0, width: 40, height: 40 }, tarjeta, ventana).left,
    ).toBe(16);
    expect(
      posicionarTarjeta({ top: 100, left: 1180, width: 20, height: 40 }, tarjeta, ventana).left,
    ).toBe(1200 - 360 - 16);
  });

  it("si el elemento ocupa casi toda la ventana, queda abajo, encima de él", () => {
    const r = posicionarTarjeta({ top: 50, left: 0, width: 1200, height: 700 }, tarjeta, ventana);
    expect(r).toEqual({ top: 800 - 200 - 16, left: 420, lado: "encima" });
  });

  it("un elemento sin tamaño (oculto) cuenta como si no hubiera", () => {
    const r = posicionarTarjeta({ top: 0, left: 0, width: 0, height: 0 }, tarjeta, ventana);
    expect(r.lado).toBe("centro");
  });
});

describe("posicionarTarjeta en pantallas chicas", () => {
  it("en horizontal, si no cabe arriba ni abajo, va al lado del elemento", () => {
    const ventana = { ancho: 844, alto: 390 };
    const tarjeta = { ancho: 416, alto: 280 };
    const r = posicionarTarjeta({ top: 150, left: 24, width: 200, height: 60 }, tarjeta, ventana);
    expect(r.lado).toBe("derecha");
    expect(r.left).toBe(24 + 200 + 12);
    // Centrada en alto respecto al elemento, sin salirse de la ventana.
    expect(r.top).toBe(150 + 30 - 140);
  });

  it("si al lado derecho no hay espacio, va al izquierdo", () => {
    const ventana = { ancho: 844, alto: 390 };
    const tarjeta = { ancho: 416, alto: 280 };
    const r = posicionarTarjeta({ top: 150, left: 600, width: 200, height: 60 }, tarjeta, ventana);
    expect(r).toEqual({ top: 40, left: 600 - 12 - 416, lado: "izquierda" });
  });

  it("un elemento más alto que la ventana no se pone al lado: queda encima", () => {
    const ventana = { ancho: 1400, alto: 800 };
    const tarjeta = { ancho: 360, alto: 200 };
    const r = posicionarTarjeta({ top: 0, left: 600, width: 400, height: 1200 }, tarjeta, ventana);
    expect(r.lado).toBe("encima");
  });
});

describe("planDesplazamiento", () => {
  const tarjeta = { ancho: 358, alto: 300 };
  const celular = { ancho: 390, alto: 640 };
  const tapadoArriba = 185; // barra superior fija del celular

  /** Dónde queda el elemento tras aplicar el plan (como lo haría el navegador). */
  function aplicar(
    rect: { top: number; left: number; width: number; height: number },
    plan: ReturnType<typeof planDesplazamiento>,
    alto: number,
  ) {
    const top =
      plan.bloque === "center"
        ? (alto - rect.height) / 2
        : plan.bloque === "start"
          ? plan.margen
          : alto - plan.margen - rect.height;
    return { ...rect, top };
  }

  it("en pantallas grandes centra el elemento, como antes", () => {
    const ventana = { ancho: 1280, alto: 800 };
    const rect = { top: 900, left: 100, width: 200, height: 60 };
    expect(planDesplazamiento(rect, tarjeta, ventana, { tapadoArriba: 77 })).toEqual({
      bloque: "center",
      margen: 0,
    });
  });

  it("en el celular sube el elemento hasta debajo de la barra y deja la tarjeta debajo", () => {
    const rect = { top: 500, left: 16, width: 200, height: 60 };
    const plan = planDesplazamiento(rect, tarjeta, celular, { tapadoArriba });
    expect(plan).toEqual({ bloque: "start", margen: tapadoArriba + 16 });
    const final = aplicar(rect, plan, celular.alto);
    const pos = posicionarTarjeta(final, tarjeta, celular);
    expect(pos.lado).toBe("abajo");
    // La tarjeta empieza después del elemento: no lo tapa.
    expect(pos.top).toBeGreaterThanOrEqual(final.top + final.height);
  });

  it("si la página no deja subir el elemento, lo baja y pone la tarjeta arriba", () => {
    const rect = { top: 300, left: 16, width: 200, height: 60 };
    // Ya está al final de la página: no se puede desplazar más hacia abajo.
    const plan = planDesplazamiento(rect, tarjeta, celular, {
      tapadoArriba,
      minDelta: -400,
      maxDelta: 0,
    });
    expect(plan).toEqual({ bloque: "end", margen: 16 });
  });

  it("un elemento más alto que el espacio libre se muestra desde su borde de arriba", () => {
    const rect = { top: 700, left: 0, width: 390, height: 1500 };
    expect(planDesplazamiento(rect, tarjeta, celular, { tapadoArriba })).toEqual({
      bloque: "start",
      margen: tapadoArriba + 16,
    });
  });

  it("nunca deja el elemento escondido debajo de la barra superior al centrarlo", () => {
    // Ventana baja: centrado, el elemento quedaría bajo la barra.
    const ventana = { ancho: 1280, alto: 300 };
    const rect = { top: 400, left: 100, width: 200, height: 60 };
    const plan = planDesplazamiento(rect, { ancho: 360, alto: 100 }, ventana, {
      tapadoArriba: 150,
    });
    expect(plan.bloque).not.toBe("center");
  });
});
