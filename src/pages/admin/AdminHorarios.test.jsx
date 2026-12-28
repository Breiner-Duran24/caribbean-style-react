import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../services/adminService", () => ({
  listarTodosBarberos: vi.fn().mockResolvedValue([{ id: "b1", nombre: "Juan", activo: true }]),
  cargarHorariosBarbero: vi.fn().mockResolvedValue({ horarios: [{ dia: 1, inicio: "09:15:00", fin: "20:00:00" }], almuerzo: null, libres: [{ fecha: "2026-12-31" }] }),
  guardarHorarioBarbero: vi.fn().mockResolvedValue(undefined),
  agregarDiaLibre: vi.fn(), quitarDiaLibre: vi.fn(), mensajeAdminCompleto: () => "error",
}));
import { guardarHorarioBarbero } from "../../services/adminService";
import AdminHorarios from "./AdminHorarios";

describe("AdminHorarios", () => {
  it("carga el horario y los días libres del barbero", async () => {
    render(<AdminHorarios />);
    await waitFor(() => expect(screen.getByLabelText("Trabaja Lunes")).toBeChecked());
    expect(screen.getByLabelText("Trabaja Martes")).not.toBeChecked();
    expect(screen.getByText("2026-12-31")).toBeInTheDocument();
  });
  it("rechaza una salida anterior a la entrada", async () => {
    render(<AdminHorarios />);
    await waitFor(() => expect(screen.getByLabelText("Trabaja Lunes")).toBeChecked());
    const salida = screen.getByLabelText("Salida Lunes");
    await userEvent.clear(salida);
    await userEvent.type(salida, "08:00");
    await userEvent.click(screen.getByRole("button", { name: "Guardar horario" }));
    expect(await screen.findByText(/la salida debe ser después/)).toBeInTheDocument();
    expect(guardarHorarioBarbero).not.toHaveBeenCalled();
  });
  it("guarda un horario válido", async () => {
    render(<AdminHorarios />);
    await waitFor(() => expect(screen.getByLabelText("Trabaja Lunes")).toBeChecked());
    await userEvent.click(screen.getByRole("button", { name: "Guardar horario" }));
    await waitFor(() => expect(guardarHorarioBarbero).toHaveBeenCalled());
    expect(await screen.findByText("Horario guardado.")).toBeInTheDocument();
  });
});
