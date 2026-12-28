import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ServicioCard from "./ServicioCard";

const s = { id: 1, nombre: "Corte clásico", precio: 25000, duracion_min: 30 };
describe("ServicioCard", () => {
  it("muestra nombre y duración", () => { render(<ServicioCard servicio={s} onReservar={() => {}} />); expect(screen.getByText("Corte clásico")).toBeInTheDocument(); expect(screen.getByText("30 min")).toBeInTheDocument(); });
  it("muestra el precio en pesos", () => { render(<ServicioCard servicio={s} onReservar={() => {}} />); expect(screen.getByText(/25.000/)).toBeInTheDocument(); });
  it("avisa al tocar Reservar", async () => { const fn = vi.fn(); render(<ServicioCard servicio={s} onReservar={fn} />); await userEvent.click(screen.getByRole("button", { name: "Reservar" })); expect(fn).toHaveBeenCalledWith(s); });
});
