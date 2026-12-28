import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../services/adminService", () => ({
  listarTodosServicios: vi.fn().mockResolvedValue([{ id: 1, nombre: "Corte", precio: 20000, duracion_min: 30, activo: true }]),
  crearServicio: vi.fn().mockResolvedValue(undefined),
  guardarServicio: vi.fn().mockResolvedValue(undefined),
  mensajeAdmin: () => "error",
}));
import { crearServicio, guardarServicio } from "../../services/adminService";
import AdminServicios from "./AdminServicios";

beforeEach(() => { crearServicio.mockClear(); guardarServicio.mockClear(); });

describe("AdminServicios", () => {
  it("lista los servicios existentes", async () => {
    render(<AdminServicios />);
    expect(await screen.findByDisplayValue("Corte")).toBeInTheDocument();
  });
  it("no agrega un servicio sin nombre", async () => {
    render(<AdminServicios />);
    await screen.findByDisplayValue("Corte");
    await userEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(await screen.findByText(/Escribe el nombre/)).toBeInTheDocument();
    expect(crearServicio).not.toHaveBeenCalled();
  });
  it("agrega un servicio nuevo", async () => {
    render(<AdminServicios />);
    await screen.findByDisplayValue("Corte");
    await userEvent.type(screen.getByLabelText("Nombre del nuevo servicio"), "Barba");
    await userEvent.click(screen.getByRole("button", { name: "Agregar" }));
    await waitFor(() => expect(crearServicio).toHaveBeenCalledWith(expect.objectContaining({ nombre: "Barba" })));
  });
  it("guarda cambios de un servicio", async () => {
    render(<AdminServicios />);
    await screen.findByDisplayValue("Corte");
    const precio = within(screen.getByRole("table")).getByLabelText("Precio");
    await userEvent.clear(precio);
    await userEvent.type(precio, "25000");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(guardarServicio).toHaveBeenCalledWith(1, expect.objectContaining({ precio: 25000 })));
  });
});
