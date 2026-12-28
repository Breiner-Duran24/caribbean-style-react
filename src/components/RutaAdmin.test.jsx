import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

let auth = { rol: null, cargando: false };
vi.mock("../context/AuthContext", () => ({ useAuth: () => auth }));
import RutaAdmin from "./RutaAdmin";

function montar() {
  return render(
    <MemoryRouter initialEntries={["/admin"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/admin" element={<RutaAdmin><p>Panel secreto</p></RutaAdmin>} />
        <Route path="/acceso" element={<p>Pantalla de acceso</p>} />
      </Routes>
    </MemoryRouter>
  );
}
describe("RutaAdmin", () => {
  it("visitante va al acceso", () => { auth = { rol: null, cargando: false }; montar(); expect(screen.getByText("Pantalla de acceso")).toBeInTheDocument(); });
  it("barbero no entra al panel", () => { auth = { rol: "barbero", cargando: false }; montar(); expect(screen.queryByText("Panel secreto")).not.toBeInTheDocument(); });
  it("admin sí entra", () => { auth = { rol: "admin", cargando: false }; montar(); expect(screen.getByText("Panel secreto")).toBeInTheDocument(); });
});
