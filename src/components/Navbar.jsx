import { NavLink, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const enlace = ({ isActive }) =>
  "rounded-full px-4 py-2 text-[15px] " + (isActive ? "bg-oro font-semibold text-black" : "text-white hover:bg-oro/20");

export default function Navbar() {
  const { rol, logout } = useAuth();
  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b-2 border-oro bg-black px-6 py-3">
      <Link to="/" className="flex items-center gap-2 font-bold uppercase tracking-wide text-white no-underline">
        <img src="/logo.jpg" alt="Logo Caribbean Style" className="h-10 w-10 rounded-full border-2 border-oro" />
        Caribbean Style
      </Link>
      <nav className="flex flex-wrap items-center gap-1" aria-label="Principal">
        <NavLink to="/" end className={enlace}>Inicio</NavLink>
        <NavLink to="/servicios" className={enlace}>Servicios</NavLink>
        <NavLink to="/reservar" className={enlace}>Reservar</NavLink>
        <NavLink to="/mi-cita" className={enlace}>Mi cita</NavLink>
        <NavLink to="/resenas" className={enlace}>Reseñas</NavLink>
        {rol === "admin" && <NavLink to="/admin" className={enlace}>Panel</NavLink>}
        {rol === "barbero" && <NavLink to="/barbero" className={enlace}>Mi panel</NavLink>}
        {rol ? (
          <button onClick={logout} className="rounded-full border border-oro px-4 py-2 font-semibold text-oro">Salir</button>
        ) : (
          <NavLink to="/acceso" className="rounded-full border border-oro px-4 py-2 font-semibold text-oro">Ingresar</NavLink>
        )}
      </nav>
    </header>
  );
}
