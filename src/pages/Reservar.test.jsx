import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("../services/serviciosService", () => ({
  listarServicios: vi.fn().mockResolvedValue([{ id: 1, nombre: "Corte", precio: 20000, duracion_min: 30 }]),
  listarBarberos: vi.fn().mockResolvedValue([{ id: "b1", nombre: "Juan" }]),
}));
// Se simula solo la capa de red (supabase.rpc); citasService corre de verdad.
const rpc = vi.fn();
vi.mock("../lib/supabase", () => ({ supabase: { rpc: (...a) => rpc(...a) } }));
import Reservar from "./Reservar";

const montar = () => render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Reservar /></MemoryRouter>);
function simularRed(respuestaCrear) {
  rpc.mockImplementation(async (nombre) => {
    if (nombre === "disponibilidad") return { data: [{ hora: "10:00" }, { hora: "10:30" }], error: null };
    return respuestaCrear;
  });
}
beforeEach(() => { rpc.mockReset(); localStorage.clear(); });

describe("Reservar", () => {
  it("valida el nombre antes de enviar", async () => {
    simularRed({ data: {}, error: null });
    montar();
    await userEvent.type(screen.getByLabelText(/nombre/i), "Carlos");
    await userEvent.click(screen.getByRole("button", { name: /confirmar/i }));
    expect(await screen.findByText(/nombre y apellido reales/i)).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith("crear_cita", expect.anything());
  });
  it("envía la reserva cuando todo es válido", async () => {
    simularRed({ data: { barbero: "Juan" }, error: null });
    montar();
    await waitFor(() => expect(screen.getByRole("option", { name: "10:00" })).toBeInTheDocument());
    await userEvent.type(screen.getByLabelText(/nombre/i), "carlos pérez");
    await userEvent.type(screen.getByLabelText(/celular/i), "3042955886");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: /confirmar/i }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("crear_cita", expect.objectContaining({ p_cliente: "Carlos Pérez", p_telefono: "3042955886", p_hora: "10:00", p_acepta: true })));
  });
  it("muestra el error del servidor", async () => {
    simularRed({ data: null, error: { message: "hora_no_disponible" } });
    montar();
    await waitFor(() => expect(screen.getByRole("option", { name: "10:00" })).toBeInTheDocument());
    await userEvent.type(screen.getByLabelText(/nombre/i), "carlos pérez");
    await userEvent.type(screen.getByLabelText(/celular/i), "3042955886");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: /confirmar/i }));
    expect(await screen.findByText(/ya no está disponible/i)).toBeInTheDocument();
  });
});
