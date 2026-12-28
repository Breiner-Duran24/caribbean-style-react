import { describe, it, expect } from "vitest";
import { nombreValido, telefonoValido, motivoValido, correoValido, limpiarNombre, limpiarTelefono } from "./validaciones";

describe("nombreValido", () => {
  it("acepta nombre y apellido reales", () => expect(nombreValido("Carlos Pérez")).toBe(true));
  it("rechaza una sola palabra", () => expect(nombreValido("Carlos")).toBe(false));
  it("rechaza letras sueltas", () => expect(nombreValido("A B")).toBe(false));
  it("rechaza texto sin vocales", () => expect(nombreValido("Xzq Wrt")).toBe(false));
  it("rechaza letras repetidas tres veces", () => expect(nombreValido("Caaarlos Pérez")).toBe(false));
});
describe("telefonoValido", () => {
  it("acepta 10 dígitos que empiezan por 3", () => expect(telefonoValido("3042955886")).toBe(true));
  it("rechaza si no empieza por 3", () => expect(telefonoValido("2042955886")).toBe(false));
  it("rechaza longitud incorrecta", () => expect(telefonoValido("304295")).toBe(false));
});
describe("otros validadores", () => {
  it("motivo mínimo 8 letras", () => { expect(motivoValido("corto")).toBe(false); expect(motivoValido("Tengo una cita médica")).toBe(true); });
  it("correo", () => { expect(correoValido("a@b.co")).toBe(true); expect(correoValido("a@b")).toBe(false); });
  it("limpiarNombre capitaliza y quita números", () => expect(limpiarNombre("jUAN 3pérez")).toBe("Juan Pérez"));
  it("limpiarTelefono solo números, máximo 10", () => expect(limpiarTelefono("30a42-955886999")).toBe("3042955886"));
});
