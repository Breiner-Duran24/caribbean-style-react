import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Protege el panel del barbero: solo entra el rol "barbero".
export default function RutaBarbero({ children }) {
  const { rol, cargando } = useAuth();
  if (cargando) return <p>Cargando…</p>;
  if (rol !== "barbero") return <Navigate to="/acceso" replace />;
  return children;
}
