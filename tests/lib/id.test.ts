import { afterEach, describe, expect, it, vi } from "vitest";
import { generarId } from "@/lib/id";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => vi.unstubAllGlobals());

describe("generarId", () => {
  it("genera ids distintos con formato UUID", () => {
    const a = generarId();
    expect(a).toMatch(UUID);
    expect(generarId()).not.toBe(a);
  });

  it("funciona sin crypto.randomUUID (página abierta por http desde otro equipo)", () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(generarId()).toMatch(UUID);
  });
});
