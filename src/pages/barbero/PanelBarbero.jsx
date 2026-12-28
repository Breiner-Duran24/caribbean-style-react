import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useMisCitas } from "../../hooks/useMisCitas";
import Alerta from "../../components/Alerta";

const enlace = ({ isActive }) =>
  "rounded-full border border-oro px-4 py-2 text-[15px] font-semibold " + (isActive ? "bg-oro text-black" : "text-oro hover:bg-oro/20");

// Marco del panel: menu propio y citas compartidas con las tres pantallas (useOutletContext).
export default function PanelBarbero() {
  const { nombre } = useAuth();
  const { citas, error, acciones } = useMisCitas();
  return (
    <>
      <nav className="mb-4 flex flex-wrap items-center gap-2" aria-label="Panel del barbero">
        <NavLink to="/barbero" end className={enlace}>Mi agenda</NavLink>
        <NavLink to="/barbero/servicios" className={enlace}>Mis servicios</NavLink>
        <NavLink to="/barbero/estadisticas" className={enlace}>Mis estadísticas</NavLink>
        <span className="text-stone-400">{nombre}</span>
      </nav>
      {error && <div className="mb-4"><Alerta>{error}</Alerta></div>}
      {citas ? <Outlet context={{ citas, acciones }} /> : !error && <p>Cargando…</p>}
    </>
  );
}
