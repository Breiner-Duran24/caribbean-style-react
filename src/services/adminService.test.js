import { describe, it, expect, vi, beforeEach } from "vitest";

const rpc = vi.fn();
const llamadas = [];
// Constructor de consultas falso: registra la cadena y resuelve al final.
function cadena(tabla, resultado) {
  const reg = { tabla, pasos: [] };
  llamadas.push(reg);
  const p = new Proxy(function () {}, {
    get(_, prop) {
      if (prop === "then") return (ok) => Promise.resolve(resultado(tabla)).then(ok);
      return (...args) => { reg.pasos.push([prop, ...args]); return p; };
    },
  });
  return p;
}
let resultado = () => ({ data: [], error: null });
vi.mock("../lib/supabase", () => ({ supabase: { rpc: (...a) => rpc(...a), from: (t) => cadena(t, resultado) } }));
import * as admin from "./adminService";

beforeEach(() => { rpc.mockReset(); llamadas.length = 0; resultado = () => ({ data: [], error: null }); });

describe("adminService", () => {
  it("cancelarCita llama a admin_cancelar_cita con el motivo", async () => {
    rpc.mockResolvedValue({ error: null });
    await admin.cancelarCita("cita-10", "Inconveniente laboral");
    expect(rpc).toHaveBeenCalledWith("admin_cancelar_cita", { p_cita: "cita-10", p_motivo: "Inconveniente laboral" });
  });
  it("cancelarCita lanza el error del servidor", async () => {
    rpc.mockResolvedValue({ error: { message: "error_prueba" } });
    await expect(admin.cancelarCita("cita-10", "Motivo valido de prueba")).rejects.toBeTruthy();
  });
  it("cambiarBarbero usa la función SQL admin_cambiar_barbero", async () => {
    rpc.mockResolvedValue({ error: null });
    await admin.cambiarBarbero("cita-10", "b-alejandro");
    expect(rpc).toHaveBeenCalledWith("admin_cambiar_barbero", { p_cita: "cita-10", p_barbero: "b-alejandro" });
  });
  it("crearServicio inserta en la tabla servicios", async () => {
    await admin.crearServicio({ nombre: "Perfilado de barba", precio: 18000, duracion_min: 25 });
    expect(llamadas[0].tabla).toBe("servicios");
    expect(llamadas[0].pasos[0]).toEqual(["insert", { nombre: "Perfilado de barba", precio: 18000, duracion_min: 25 }]);
  });
  it("guardarServicio actualiza por id", async () => {
    await admin.guardarServicio(5, { precio: 22000 });
    expect(llamadas[0].pasos).toEqual([["update", { precio: 22000 }], ["eq", "id", 5]]);
  });
  it("listarTodosBarberos une el correo de cada barbero", async () => {
    resultado = (t) =>
      t === "barberos"
        ? {
            data: [
              { id: "b1", nombre: "Breiner Duran" },
              { id: "b2", nombre: "Alejandro Soto" },
            ],
            error: null,
          }
        : { data: [{ barbero_id: "b1", email: "breiner.duran@caribbean.co" }], error: null };
    const r = await admin.listarTodosBarberos();
    expect(r.find((b) => b.id === "b1").email).toBe("breiner.duran@caribbean.co");
    expect(r.find((b) => b.id === "b2").email).toBe("");
  });
  it("aprobarResena actualiza el campo aprobada", async () => {
    await admin.aprobarResena("res-04", true);
    expect(llamadas[0].pasos[0]).toEqual(["update", { aprobada: true }]);
  });
  it("mensajeAdmin traduce códigos de error", () => {
    expect(admin.mensajeAdmin({ code: "23505" })).toMatch(/Ya existe/);
    expect(admin.mensajeAdmin({ code: "23P01" })).toMatch(/ocupado/);
    expect(admin.mensajeAdmin({ message: "hora_no_disponible" })).toMatch(/no está disponible/);
    expect(admin.mensajeAdmin({})).toMatch(/No se pudo/);
  });
});

describe("adminService (etapa 2)", () => {
  it("crearCitaAdmin envía celular nulo si está vacío y el consentimiento", async () => {
    rpc.mockResolvedValue({ error: null });
    await admin.crearCitaAdmin({
      cliente: "Diana Guapo",
      telefono: "",
      servicioId: 2,
      barberoId: "b-breiner",
      fecha: "2026-12-31",
      hora: "14:00",
      acepta: false,
    });
    expect(rpc).toHaveBeenCalledWith(
      "admin_crear_cita",
      expect.objectContaining({ p_telefono: null, p_acepta: false, p_barbero: "b-breiner" })
    );
  });
  it("reprogramarCita usa admin_reprogramar", async () => {
    rpc.mockResolvedValue({ error: null });
    await admin.reprogramarCita("cita-10", "2026-12-31", "15:30");
    expect(rpc).toHaveBeenCalledWith("admin_reprogramar", { p_cita: "cita-10", p_fecha: "2026-12-31", p_hora: "15:30" });
  });
  it("claveAleatoria cumple las reglas: 12 caracteres, letras y números", () => {
    for (let i = 0; i < 20; i++) {
      const k = admin.claveAleatoria();
      expect(k).toHaveLength(12);
      expect(k).toMatch(/[A-Za-z]/);
      expect(k).toMatch(/\d/);
    }
  });
  it("mensajeAdminCompleto traduce los errores del servidor", () => {
    expect(admin.mensajeAdminCompleto({ message: "solo_pendientes" })).toMatch(/pendientes/);
    expect(admin.mensajeAdminCompleto({ message: "motivo_requerido" })).toMatch(/motivo/);
    expect(admin.mensajeAdminCompleto({ message: "hora_no_disponible" })).toMatch(/no está disponible/);
  });
});