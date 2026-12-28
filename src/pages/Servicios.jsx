import { useNavigate } from "react-router-dom";
import { listarServicios } from "../services/serviciosService";
import { useCargar } from "../hooks/useCargar";
import ServicioCard from "../components/ServicioCard";
import Alerta from "../components/Alerta";

export default function Servicios() {
  const navigate = useNavigate();
  const { datos, cargando, error } = useCargar(listarServicios);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Servicios</h1>
      {cargando && <p>Cargando servicios…</p>}
      <Alerta>{error && "No se pudieron cargar los servicios."}</Alerta>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(datos || []).map((s) => (
          <ServicioCard key={s.id} servicio={s} onReservar={(sv) => navigate("/reservar?servicio=" + sv.id)} />
        ))}
      </div>
    </>
  );
}
