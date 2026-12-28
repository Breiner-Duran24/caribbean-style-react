import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

let auth = { rol: null, cargando: false };
vi.mock("../context/AuthContext", () => ({ useAuth: () => auth }));
import RutaBarbero from "./RutaBarbero";

function montar() {
  return render(
    <MemoryRouter initialEntries={["/barbero"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/barbero" element={<RutaBarbero><p>Agenda privada</p></RutaBarbero>} />
        <Route path="/acceso" element={<p>Pantalla de acceso</p>} />
      </Routes>
    </MemoryRouter>
  );
}
describe("RutaBarbero", () => {
  it("visitante va al acceso", () => { auth = { rol: null, cargando: false }; montar(); expect(screen.getByText("Pantalla de acceso")).toBeInTheDocument(); });
  it("administrador no entra a la agenda del barbero", () => { auth = { rol: "admin", cargando: false }; montar(); expect(screen.queryByText("Agenda privada")).not.toBeInTheDocument(); });
  it("barbero sí entra", () => { auth = { rol: "barbero", cargando: false }; montar(); expect(screen.getByText("Agenda privada")).toBeInTheDocument(); });
});
