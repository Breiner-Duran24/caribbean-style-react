import { useOutletContext } from "react-router-dom";
import { hoyISO } from "../../utils/formato";
import { estaAnulada, resumenCitas } from "../../utils/citas";
import Tarjeta from "../../components/Tarjeta";
import Indicador from "../../components/Indicador";
import ListaCitas from "../../components/ListaCitas";

export default function BarberoAgenda() {
  const { citas, acciones } = useOutletContext();
  const hoy = hoyISO();
  const r = resumenCitas(citas);
  const activas = citas.filter((c) => !estaAnulada(c));
  const deHoy = activas.filter((c) => c.fecha === hoy);
  const proximas = activas.filter((c) => c.fecha > hoy && c.estado !== "completada");
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Indicador titulo="Citas de hoy" valor={deHoy.length} />
        <Indicador titulo="Pendientes" valor={r.pendientes} />
        <Indicador titulo="En curso" valor={r.enCurso} />
        <Indicador titulo="Terminadas" valor={r.completadas} />
      </div>
      <Tarjeta titulo="Citas de hoy"><ListaCitas citas={deHoy} acciones={acciones} vacio="No tienes citas hoy." /></Tarjeta>
      <Tarjeta titulo="Próximas citas"><ListaCitas citas={proximas} vacio="No tienes citas próximas." /></Tarjeta>
    </>
  );
}
