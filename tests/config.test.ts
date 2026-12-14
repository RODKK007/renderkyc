import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("next.config", () => {
  it("redirige la raíz / a /formularios (el proxy decide luego si hace falta login)", async () => {
    const redirecciones = (await nextConfig.redirects?.()) ?? [];
    expect(redirecciones).toContainEqual({
      source: "/",
      destination: "/formularios",
      permanent: false,
    });
  });
});
