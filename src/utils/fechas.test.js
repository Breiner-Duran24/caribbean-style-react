import { describe, it, expect } from "vitest";
import { sumarDias, rangoPeriodo, diaSemana, mins, hm, bloqueo } from "./fechas";

describe("fechas", () => {
  it("sumarDias cruza meses y años", () => {
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("la semana va de lunes a domingo", () => {
    expect(rangoPeriodo("semana", "2026-12-27")).toEqual(["2026-12-21", "2026-12-27"]); // domingo
    expect(rangoPeriodo("semana", "2026-12-23")).toEqual(["2026-12-21", "2026-12-27"]);
  });
  it("el mes va del 1 al último día", () => {
    expect(rangoPeriodo("mes", "2026-02-10")).toEqual(["2026-02-01", "2026-02-28"]);
    expect(rangoPeriodo("dia", "2026-12-27")).toEqual(["2026-12-27", "2026-12-27"]);
  });
  it("diaSemana y mins", () => { expect(diaSemana("2026-12-27")).toBe(0); expect(mins("09:15")).toBe(555); });
  it("hm muestra la hora de Bogotá", () => expect(hm("2026-12-27T14:45:00Z")).toBe("09:45"));
  it("bloqueo: día libre, fuera de horario, almuerzo y libre", () => {
    const base = { barberoId: "b1", fecha: "2026-12-28", horarios: [{ barbero_id: "b1", dia: 1, inicio: "09:00:00", fin: "18:00:00" }], descansos: [{ barbero_id: "b1", dia: null, inicio: "12:00:00", fin: "13:00:00" }], libres: [] };
    expect(bloqueo({ ...base, minutos: 8 * 60 })).toBe("Fuera de horario");
    expect(bloqueo({ ...base, minutos: 12 * 60 + 30 })).toBe("Almuerzo");
    expect(bloqueo({ ...base, minutos: 10 * 60 })).toBe("");
    expect(bloqueo({ ...base, minutos: 10 * 60, libres: [{ barbero_id: "b1", fecha: "2026-12-28" }] })).toBe("Día libre");
  });
});
