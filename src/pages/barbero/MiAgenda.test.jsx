import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hoyISO } from "../../utils/formato";

vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ perfil: { rol: "barbero", nombre: "Juan" } }) }));
const hoy = hoyISO();
const citas = [
  { id: "a", fecha: hoy, inicio: hoy + "T15:00:00Z", cliente: "Carlos Pérez", telefono: "3042955886", servicio: "Corte", precio: 16000, estado: "pendiente", llego_en: null },
  { id: "b", fecha: hoy, inicio: hoy + "T16:00:00Z", cliente: "Luis Gómez", telefono: "3001234567", servicio: "Barba", precio: 12000, estado: "completada", llego_en: null },
];
vi.mock("../../services/barberoService", async (orig) => {
  const real = await orig();
  return { ...real, listarMisCitas: vi.fn(), cambiarEstadoCita: vi.fn(), registrarLlegada: vi.fn() };
});
import { listarMisCitas, cambiarEstadoCita } from "../../services/barberoService";
import MiAgenda from "./MiAgenda";

beforeEach(() => { listarMisCitas.mockReset(); cambiarEstadoCita.mockReset(); listarMisCitas.mockResolvedValue(citas); cambiarEstadoCita.mockResolvedValue(undefined); });

describe("MiAgenda (panel del barbero)", () => {
  it("muestra el nombre del barbero y sus citas de hoy", async () => {
    render(<MiAgenda />);
    expect(await screen.findByText(/Carlos Pérez/)).toBeInTheDocument();
    expect(screen.getByText("Barbero: Juan")).toBeInTheDocument();
  });
  it("calcula lo generado solo con citas terminadas", async () => {
    render(<MiAgenda />);
    expect(await screen.findByText(/1 terminados/)).toBeInTheDocument();
  });
  it("muestra las pendientes de días anteriores con sus botones", async () => {
    listarMisCitas.mockResolvedValue([{ id: "z", fecha: "2020-01-01", inicio: "2020-01-01T15:00:00Z", cliente: "Pedro Rojas", telefono: "3001112233", servicio: "Corte", precio: 16000, estado: "pendiente", llego_en: null }]);
    render(<MiAgenda />);
    expect(await screen.findByText(/Pendientes de días anteriores/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Completar" })).toBeInTheDocument();
  });
  it("inicia una cita pendiente", async () => {
    render(<MiAgenda />);
    await userEvent.click(await screen.findByRole("button", { name: "Iniciar" }));
    await waitFor(() => expect(cambiarEstadoCita).toHaveBeenCalledWith("a", "en curso"));
  });
  it("muestra el error traducido si el servidor rechaza", async () => {
    cambiarEstadoCita.mockRejectedValue(new Error("transicion_invalida"));
    render(<MiAgenda />);
    await userEvent.click(await screen.findByRole("button", { name: "Completar" }));
    expect(await screen.findByText(/no es válido/)).toBeInTheDocument();
  });
});
