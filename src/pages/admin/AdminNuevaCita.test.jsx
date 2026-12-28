import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../services/adminService", () => ({
  listarTodosServicios: vi.fn().mockResolvedValue([{ id: 1, nombre: "Corte", precio: 16000, duracion_min: 30, activo: true }]),
  listarTodosBarberos: vi.fn().mockResolvedValue([{ id: "b1", nombre: "Juan", activo: true }]),
  crearCitaAdmin: vi.fn().mockResolvedValue(undefined),
  mensajeAdminCompleto: () => "error",
}));
vi.mock("../../services/citasService", () => ({ horasDisponibles: vi.fn().mockResolvedValue(["10:00", "10:30"]) }));
import { crearCitaAdmin } from "../../services/adminService";
import AdminNuevaCita from "./AdminNuevaCita";

beforeEach(() => crearCitaAdmin.mockClear());
const listo = () => waitFor(() => expect(screen.getByRole("option", { name: "10:00" })).toBeInTheDocument());

describe("AdminNuevaCita", () => {
  it("pide la autorización de datos si se da el celular", async () => {
    render(<AdminNuevaCita />);
    await listo();
    await userEvent.type(screen.getByLabelText(/Nombre del cliente/), "carlos");
    await userEvent.type(screen.getByLabelText(/Celular/), "3042955886");
    await userEvent.click(screen.getByRole("button", { name: "Registrar cita" }));
    expect((await screen.findAllByText(/autorizó el tratamiento/)).length).toBeGreaterThan(0);
    expect(crearCitaAdmin).not.toHaveBeenCalled();
  });
  it("rechaza un celular que no empieza por 3", async () => {
    render(<AdminNuevaCita />);
    await listo();
    await userEvent.type(screen.getByLabelText(/Nombre del cliente/), "carlos");
    await userEvent.type(screen.getByLabelText(/Celular/), "2042955886");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Registrar cita" }));
    expect(await screen.findByText(/empezar por 3/)).toBeInTheDocument();
  });
  it("registra una cita sin celular (cliente presencial)", async () => {
    render(<AdminNuevaCita />);
    await listo();
    await userEvent.type(screen.getByLabelText(/Nombre del cliente/), "carlos");
    await userEvent.click(screen.getByRole("button", { name: "Registrar cita" }));
    await waitFor(() => expect(crearCitaAdmin).toHaveBeenCalledWith(expect.objectContaining({ cliente: "Carlos", telefono: "", servicioId: 1, barberoId: "b1", hora: "10:00" })));
    expect(await screen.findByText("Cita registrada.")).toBeInTheDocument();
  });
});
