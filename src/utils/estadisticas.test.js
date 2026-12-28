import { describe, it, expect } from "vitest";
import { resumenDe, pct, porDia, porBarbero, porServicio } from "./estadisticas";

const c = (o) => ({ fecha: "2026-12-27", estado: "pendiente", precio: 10000, servicio: "Corte", barbero_id: "b1", barbero: "Juan", ...o });

describe("estadisticas", () => {
  it("cumplimiento = completadas / (completadas + canceladas + inasistencias)", () => {
    const r = resumenDe([c({ estado: "completada" }), c({ estado: "completada" }), c({ estado: "completada" }), c({ estado: "cancelada" })]);
    expect(r.cumpl).toBe(75);
    expect(r.ing).toBe(30000);
  });
  it("sin citas resueltas el cumplimiento no se inventa", () => {
    expect(resumenDe([c({})]).cumpl).toBeNull();
    expect(pct(null)).toBe("—");
    expect(pct(80)).toBe("80 %");
  });
  it("porDia incluye los días sin citas", () => {
    const d = porDia([c({ fecha: "2026-12-27" })], "2026-12-26", "2026-12-28");
    expect(d.map((x) => x.r.total)).toEqual([0, 1, 0]);
  });
  it("porBarbero usa el nombre y agrupa 'Sin asignar'", () => {
    const r = porBarbero([c({}), c({ barbero_id: null, barbero: "Sin asignar" })], { b1: "Juan" });
    expect(r.map((x) => x.nombre).sort()).toEqual(["Juan", "Sin asignar"]);
  });
  it("porServicio ignora canceladas y ordena de mayor a menor", () => {
    const r = porServicio([c({ servicio: "Barba" }), c({}), c({}), c({ estado: "cancelada", servicio: "Barba" })]);
    expect(r).toEqual([["Corte", 2], ["Barba", 1]]);
  });
});
