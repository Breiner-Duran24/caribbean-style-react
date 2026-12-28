import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Protege el panel: solo entra el rol "admin". Los demas son enviados al acceso.
export default function RutaAdmin({ children }) {
  const { rol, cargando } = useAuth();
  if (cargando) return <p>Cargando…</p>;
  if (rol !== "admin") return <Navigate to="/acceso" replace />;
  return children;
}
