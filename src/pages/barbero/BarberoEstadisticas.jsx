import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { listarCitas } from "../../services/citasService";
import { useCargar } from "../../hooks/useCargar";
import { hoyISO, pesos } from "../../utils/formato";
import { nombreDia, rangoPeriodo } from "../../utils/fechas";
import { resumenCitas, resumenPorDia } from "../../utils/citas";
import Tarjeta from "../../components/Tarjeta";
import Campo, { estiloInput } from "../../components/Campo";
import Indicador from "../../components/Indicador";
import Alerta from "../../components/Alerta";

const PERIODOS = [["dia", "Día"], ["semana", "Semana"], ["mes", "Mes"]];
const COLUMNAS = ["Día", "Reservas", "Completadas", "Canceladas", "Inasist.", "Ingresos"];

export default function BarberoEstadisticas() {
  const { citas } = useOutletContext(); // cambia en cada refresco y vuelve a pedir las estadisticas
  const [periodo, setPeriodo] = useState("dia");
  const [fecha, setFecha] = useState(hoyISO());
  const [desde, hasta] = rangoPeriodo(periodo, fecha);
  const { datos, error } = useCargar(() => listarCitas({ desde, hasta, limite: 1000 }), [desde, hasta, citas]);

  return (
    <>
      <Tarjeta>
        <div className="flex flex-wrap items-end gap-2">
          {PERIODOS.map(([id, texto]) => (
            <button
              key={id} type="button" aria-pressed={periodo === id} onClick={() => setPeriodo(id)}
              className={"rounded-full border px-5 py-3 font-bold " + (periodo === id ? "border-black bg-black text-oro" : "border-stone-300")}
            >{texto}</button>
          ))}
          <Campo etiqueta="Fecha de referencia">
            <input type="date" className={estiloInput} value={fecha} onChange={(e) => setFecha(e.target.value || hoyISO())} />
          </Campo>
        </div>
        <p className="mt-3 text-neutral-600">{desde === hasta ? desde : `${desde} a ${hasta}`}</p>
        <Alerta>{error && "No se pudieron cargar tus estadísticas."}</Alerta>
      </Tarjeta>
      {datos ? <Resultados citas={datos} desde={desde} hasta={hasta} /> : !error && <p>Cargando…</p>}
    </>
  );
}

function Resultados({ citas, desde, hasta }) {
  const r = resumenCitas(citas);
  const dias = resumenPorDia(citas, desde, hasta);
  const maximo = Math.max(1, ...dias.map((d) => d.ingresos));
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Indicador titulo="Reservas recibidas" valor={r.total} />
        <Indicador titulo="Completadas" valor={r.completadas} />
        <Indicador titulo="Pendientes" valor={r.pendientes + r.enCurso} />
        <Indicador titulo="Canceladas" valor={r.canceladas} />
        <Indicador titulo="Inasistencias" valor={r.inasistencias} />
        <Indicador titulo="Cumplimiento" valor={r.cumplimiento === null ? "—" : r.cumplimiento + " %"} />
        <Indicador titulo="Ingresos generados" valor={pesos(r.ingresos)} />
      </div>
      <Tarjeta titulo="Por día">
        <p className="mb-2 text-sm text-neutral-600">Cumplimiento = completadas ÷ (completadas + canceladas + inasistencias).</p>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[640px] text-left [&_td]:border-t [&_td]:border-stone-200 [&_td]:p-2 [&_th]:p-2">
            <thead><tr>{COLUMNAS.map((c) => <th key={c}>{c}</th>)}<th className="w-1/4"><span className="sr-only">Gráfico de ingresos</span></th></tr></thead>
            <tbody>
              {dias.map((d) => (
                <tr key={d.fecha}>
                  <td>{nombreDia(d.fecha)} {d.fecha.slice(5)}</td>
                  <td>{d.total}</td><td>{d.completadas}</td><td>{d.canceladas}</td><td>{d.inasistencias}</td>
                  <td>{pesos(d.ingresos)}</td>
                  <td><div aria-hidden="true" className="h-2.5 min-w-0.5 rounded bg-oro" style={{ width: Math.round((d.ingresos * 100) / maximo) + "%" }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tarjeta>
    </>
  );
}
