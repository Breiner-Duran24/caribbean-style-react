import { describe, it, expect } from "vitest";
import { describir } from "./AdminHistorial";

describe("describir (historial)", () => {
  it("INSERT resume la cita creada", () => {
    expect(describir({ operacion: "INSERT", despues: { servicio: "Corte", fecha: "2026-12-27", hora: "10:00", barbero: "Juan" } })).toBe("Corte · 2026-12-27 10:00 · Juan");
  });
  it("UPDATE muestra solo lo que cambió", () => {
    const t = describir({ operacion: "UPDATE", antes: { estado: "pendiente", barbero: "Juan" }, despues: { estado: "no asistio", barbero: "Juan" } });
    expect(t).toBe("Estado: pendiente → no asistió");
  });
  it("DELETE indica qué se eliminó", () => {
    expect(describir({ operacion: "DELETE", antes: { servicio: "Barba", fecha: "2026-12-20", hora: "09:00", estado: "pendiente" } })).toMatch(/Se eliminó: Barba/);
  });
});
