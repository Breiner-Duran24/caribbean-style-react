import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../services/adminService", () => ({
  cambiarEstado: vi.fn().mockResolvedValue(undefined), cambiarBarbero: vi.fn().mockResolvedValue(undefined),
  reprogramarCita: vi.fn().mockResolvedValue(undefined), marcarLlegada: vi.fn().mockResolvedValue(undefined),
  marcarInasistencia: vi.fn().mockResolvedValue(undefined), cancelarCita: vi.fn().mockResolvedValue(undefined),
  eliminarCita: vi.fn().mockResolvedValue(undefined), mensajeAdminCompleto: () => "error",
}));
vi.mock("../../services/citasService", () => ({ horasDisponibles: vi.fn().mockResolvedValue(["10:00", "10:30"]) }));
import { cancelarCita, eliminarCita, reprogramarCita } from "../../services/adminService";
import DetalleCita from "./DetalleCita";

const cita = { id: "c1", cliente: "Carlos Pérez", telefono: "3042955886", servicio: "Corte", servicio_id: 1, precio: 16000, fecha: "2099-01-01", inicio: "2099-01-01T15:00:00Z", fin: "2099-01-01T15:30:00Z", estado: "pendiente", barbero: "Juan", barbero_id: "b1", llego_en: null };
const barberos = [{ id: "b1", nombre: "Juan", activo: true }];
let hecho;
beforeEach(() => { hecho = vi.fn(); cancelarCita.mockClear(); eliminarCita.mockClear(); reprogramarCita.mockClear(); });

describe("DetalleCita", () => {
  it("exige el motivo de cancelación (mínimo 8 letras)", async () => {
    render(<DetalleCita cita={cita} barberos={barberos} onCerrar={() => {}} onHecho={hecho} />);
    await userEvent.type(screen.getByLabelText("Motivo de la cancelación"), "corto");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
    expect(cancelarCita).not.toHaveBeenCalled();
    expect(hecho).toHaveBeenCalledWith(expect.objectContaining({ tipo: "error" }), false);
  });
  it("cancela cuando el motivo es válido", async () => {
    render(<DetalleCita cita={cita} barberos={barberos} onCerrar={() => {}} onHecho={hecho} />);
    await userEvent.type(screen.getByLabelText("Motivo de la cancelación"), "El cliente no puede venir");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
    await waitFor(() => expect(cancelarCita).toHaveBeenCalledWith("c1", "El cliente no puede venir"));
  });
  it("eliminar pide confirmación con un segundo toque", async () => {
    render(<DetalleCita cita={cita} barberos={barberos} onCerrar={() => {}} onHecho={hecho} />);
    await userEvent.click(screen.getByRole("button", { name: "Eliminar cita" }));
    expect(eliminarCita).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /¿Seguro\?/ }));
    await waitFor(() => expect(eliminarCita).toHaveBeenCalledWith("c1"));
  });
  it("reprograma con una hora libre", async () => {
    render(<DetalleCita cita={cita} barberos={barberos} onCerrar={() => {}} onHecho={hecho} />);
    await waitFor(() => expect(screen.getByRole("option", { name: "10:30" })).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "Reprogramar" }));
    await waitFor(() => expect(reprogramarCita).toHaveBeenCalledWith("c1", "2099-01-01", expect.any(String)));
  });
  it("una cita cancelada no ofrece cancelar ni reprogramar", () => {
    render(<DetalleCita cita={{ ...cita, estado: "cancelada", motivo_cancelacion: "Viaje" }} barberos={barberos} onCerrar={() => {}} onHecho={hecho} />);
    expect(screen.queryByRole("button", { name: "Cancelar cita" })).not.toBeInTheDocument();
    expect(screen.queryByText("Reprogramar")).not.toBeInTheDocument();
    expect(screen.getByText(/Motivo: Viaje/)).toBeInTheDocument();
  });
});
