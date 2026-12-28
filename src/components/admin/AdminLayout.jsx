import { useEffect } from "react";
import { NavLink, Link, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { leerConfiguracion, procesarInasistencias } from "../../services/adminService";

const PESTANAS = [
  ["/admin", "Agenda", true],
  ["/admin/nueva", "Nueva cita"],
  ["/admin/reservas", "Reservas"],
  ["/admin/barberos", "Barberos"],
  ["/admin/horarios", "Horarios"],
  ["/admin/servicios", "Servicios"],
  ["/admin/estadisticas", "Estadísticas"],
  ["/admin/cancelaciones", "Cancelaciones"],
  ["/admin/resenas", "Reseñas"],
  ["/admin/historial", "Historial"],
];

const pill = ({ isActive }) =>
  "rounded-full border px-5 py-2 text-base font-medium no-underline " +
  (isActive ? "border-oro bg-oro text-black" : "border-oro/70 text-oro hover:bg-oro/15");

// Encabezado simple del panel + menú de pestañas (como en el sitio original).
export default function AdminLayout() {
  const { logout } = useAuth();

  // Si la cancelación automática está activa, el panel ejecuta el proceso cada 30 segundos.
  useEffect(() => {
    const t = setInterval(async () => {
      try { if ((await leerConfiguracion()).cancelacion_automatica === "true") await procesarInasistencias(); } catch { /* se reintenta */ }
    }, 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b-2 border-oro bg-black px-6 py-3">
        <Link to="/" className="flex items-center gap-3 font-bold uppercase tracking-wide text-white no-underline">
          <img src="/logo.jpg" alt="Logo" className="h-11 w-11 rounded-full border-2 border-oro" />
          Caribbean Style
        </Link>
        <div className="flex items-center gap-5">
          <Link to="/" className="text-white no-underline hover:text-oro">← Volver al sitio</Link>
          <button onClick={logout} className="rounded-full border border-oro px-4 py-1.5 font-semibold text-oro">Cerrar sesión</button>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-6">
        <nav className="mb-6 flex flex-wrap justify-center gap-2" aria-label="Administrador">
          {PESTANAS.map(([to, texto, end]) => <NavLink key={to} to={to} end={end} className={pill}>{texto}</NavLink>)}
        </nav>
        <Outlet />
      </div>
    </div>
  );
}
