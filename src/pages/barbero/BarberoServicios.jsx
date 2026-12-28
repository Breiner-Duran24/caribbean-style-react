import { useOutletContext } from "react-router-dom";
import { pesos } from "../../utils/formato";
import { estaAnulada, resumenCitas } from "../../utils/citas";
import Tarjeta from "../../components/Tarjeta";
import ListaCitas from "../../components/ListaCitas";

const ultimas = (citas) => [...citas].reverse().slice(0, 50);

export default function BarberoServicios() {
  const { citas, acciones } = useOutletContext();
  const { completadas, ingresos } = resumenCitas(citas);
  const abiertas = citas.filter((c) => c.estado === "pendiente" || c.estado === "en curso");
  return (
    <>
      <div className="grid items-start gap-x-4 lg:grid-cols-2">
        <Tarjeta titulo="Reservas pendientes">
          <ListaCitas citas={abiertas} acciones={acciones} vacio="No tienes reservas pendientes." />
        </Tarjeta>
        <Tarjeta titulo="Servicios terminados">
          <p className="mb-2 text-neutral-600">{completadas} terminados · {pesos(ingresos)} generados</p>
          <ListaCitas citas={ultimas(citas.filter((c) => c.estado === "completada"))} vacio="Aún no has terminado servicios." />
        </Tarjeta>
      </div>
      <Tarjeta titulo="Canceladas e inasistencias">
        <ListaCitas citas={ultimas(citas.filter(estaAnulada))} vacio="No tienes citas canceladas ni inasistencias." />
      </Tarjeta>
    </>
  );
}
