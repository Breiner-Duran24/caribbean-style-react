import { describe, it, expect, vi, beforeEach } from "vitest";

const rpc = vi.fn();
vi.mock("../lib/supabase", () => ({ supabase: { rpc: (...a) => rpc(...a) } }));
import { cambiarEstadoCita, registrarLlegada, mensajeBarbero, resumir } from "./barberoService";

beforeEach(() => rpc.mockReset());

const cita = (o) => ({ id: Math.random(), fecha: "2026-12-27", estado: "pendiente", precio: 10000, servicio: "Corte", ...o });

describe("barberoService", () => {
  it("cambiarEstadoCita llama a barbero_cambiar_estado", async () => {
    rpc.mockResolvedValue({ error: null });
    await cambiarEstadoCita("c1", "en curso");
    expect(rpc).toHaveBeenCalledWith("barbero_cambiar_estado", { p_cita: "c1", p_estado: "en curso" });
  });
  it("registrarLlegada llama a marcar_llegada", async () => {
    rpc.mockResolvedValue({ error: null });
    await registrarLlegada("c1");
    expect(rpc).toHaveBeenCalledWith("marcar_llegada", { p_cita: "c1" });
  });
  it("lanza el error del servidor", async () => {
    rpc.mockResolvedValue({ error: { message: "cita_futura" } });
    await expect(cambiarEstadoCita("c1", "completada")).rejects.toBeTruthy();
  });
  it("traduce los errores", () => {
    expect(mensajeBarbero({ message: "cita_futura" })).toMatch(/de hoy/);
    expect(mensajeBarbero({ message: "transicion_invalida" })).toMatch(/no es válido/);
    expect(mensajeBarbero({ message: "no_autorizado" })).toMatch(/no es tuya/);
    expect(mensajeBarbero({})).toMatch(/No se pudo/);
  });
  it("resumir calcula contadores y totales solo con datos reales", () => {
    const r = resumir([
      cita({ estado: "completada", precio: 20000, servicio: "Corte VIP" }),
      cita({ estado: "completada", precio: 16000 }),
      cita({ estado: "pendiente" }),
      cita({ estado: "en curso" }),
      cita({ estado: "cancelada" }),
      cita({ fecha: "2026-12-30" }),
    ], "2026-12-27");
    expect(r.terminadas.length).toBe(2);
    expect(r.totalGenerado).toBe(36000);
    expect(r.pendientes).toBe(2);
    expect(r.enCurso).toBe(1);
    expect(r.hoy.length).toBe(4);
    expect(r.proximas.length).toBe(1);
    expect(r.atrasadas.length).toBe(0);
    expect(r.canceladas.length).toBe(1);
    expect(r.porServicio[0].servicio).toBe("Corte VIP");
  });
  it("resumir separa las citas vivas de días anteriores", () => {
    const r = resumir([cita({ fecha: "2026-12-20", estado: "pendiente" }), cita({ fecha: "2026-12-20", estado: "completada" })], "2026-12-27");
    expect(r.atrasadas.length).toBe(1);
  });
  it("resumir con lista vacía da ceros", () => {
    const r = resumir([], "2026-12-27");
    expect(r.totalGenerado).toBe(0);
    expect(r.porServicio).toEqual([]);
  });
});
