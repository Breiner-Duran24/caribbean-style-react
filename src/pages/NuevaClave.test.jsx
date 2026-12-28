import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const terminar = vi.fn();
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ terminarRecuperacion: terminar }) }));
vi.mock("../services/authService", () => ({ cambiarContrasena: vi.fn() }));
import { cambiarContrasena } from "../services/authService";
import NuevaClave from "./NuevaClave";

beforeEach(() => { cambiarContrasena.mockReset(); terminar.mockReset(); });

describe("NuevaClave", () => {
  it("rechaza contraseñas cortas", async () => {
    render(<NuevaClave />);
    await userEvent.type(screen.getByLabelText(/Nueva contraseña/), "123");
    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));
    expect(await screen.findByText(/al menos 8/)).toBeInTheDocument();
    expect(cambiarContrasena).not.toHaveBeenCalled();
  });
  it("rechaza si no coinciden", async () => {
    render(<NuevaClave />);
    await userEvent.type(screen.getByLabelText(/Nueva contraseña/), "clave12345");
    await userEvent.type(screen.getByLabelText(/Repítela/), "otra123456");
    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));
    expect(await screen.findByText(/no coinciden/)).toBeInTheDocument();
  });
  it("cambia la contraseña cuando todo es válido", async () => {
    cambiarContrasena.mockResolvedValue(undefined);
    render(<NuevaClave />);
    await userEvent.type(screen.getByLabelText(/Nueva contraseña/), "clave12345");
    await userEvent.type(screen.getByLabelText(/Repítela/), "clave12345");
    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));
    await waitFor(() => expect(cambiarContrasena).toHaveBeenCalledWith("clave12345"));
    await waitFor(() => expect(terminar).toHaveBeenCalled());
  });
});
