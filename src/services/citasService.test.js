import { describe, it, expect, vi, beforeEach } from "vitest";

const rpc = vi.fn();
vi.mock("../lib/supabase", () => ({ supabase: { rpc: (...a) => rpc(...a) } }));
import { crearCita, horasDisponibles, miCita, cancelarMiCita, leerToken } from "./citasService";

beforeEach(() => { rpc.mockReset(); localStorage.clear(); });

describe("citasService", () => {
  it("crearCita llama a crear_cita con el consentimiento y guarda el token", async () => {
    rpc.mockResolvedValue({ data: { barbero: "Juan" }, error: null });
    const r = await crearCita({ cliente: "Carlos Pérez", telefono: "3042955886", servicioId: 1, barberoId: "", fecha: "2026-12-30", hora: "10:00" });
    expect(rpc).toHaveBeenCalledWith("crear_cita", expect.objectContaining({ p_cliente: "Carlos Pérez", p_acepta: true, p_barbero: null }));
    expect(r.barbero).toBe("Juan");
    expect(leerToken()).toBeTruthy();
  });
  it("crearCita lanza el error del servidor", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "hora_no_disponible" } });
    await expect(crearCita({ cliente: "A B", telefono: "3", servicioId: 1, fecha: "x", hora: "y" })).rejects.toBeTruthy();
    expect(leerToken()).toBeNull();
  });
  it("horasDisponibles devuelve horas únicas y ordenadas", async () => {
    rpc.mockResolvedValue({ data: [{ hora: "11:00" }, { hora: "10:00" }, { hora: "10:00" }], error: null });
    expect(await horasDisponibles({ fecha: "2026-12-30", servicioId: 1 })).toEqual(["10:00", "11:00"]);
  });
  it("miCita devuelve la primera fila o null", async () => {
    rpc.mockResolvedValueOnce({ data: [{ estado: "pendiente" }], error: null });
    expect((await miCita("t")).estado).toBe("pendiente");
    rpc.mockResolvedValueOnce({ data: [], error: null });
    expect(await miCita("t")).toBeNull();
  });
  it("cancelarMiCita envía el motivo", async () => {
    rpc.mockResolvedValue({ error: null });
    await cancelarMiCita("tok", "No puedo asistir");
    expect(rpc).toHaveBeenCalledWith("cancelar_cita", { p_token: "tok", p_motivo: "No puedo asistir" });
  });
});
