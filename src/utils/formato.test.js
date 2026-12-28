import { describe, it, expect } from "vitest";
import { pesos, mensajeError, hoyISO } from "./formato";

describe("formato", () => {
  it("pesos empieza con $", () => expect(pesos(25000)).toMatch(/^\$25.000$/));
  it("hoyISO tiene formato AAAA-MM-DD", () => expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/));
  it("traduce hora_no_disponible", () => expect(mensajeError({ message: "hora_no_disponible" })).toMatch(/ya no está disponible/));
  it("mensaje genérico para errores desconocidos", () => expect(mensajeError({ message: "x" })).toMatch(/No se pudo guardar/));
});
