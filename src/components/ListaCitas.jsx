import { hoyISO, pesos } from "../utils/formato";
import { horaBogota } from "../utils/fechas";
import { etiquetaEstado } from "../utils/citas";
import Boton from "./Boton";

const compacto = "!mt-0 !px-4 !py-2";

// Lista de citas del para ese día barbero. Si recibe "acciones", muestra los botones en las citas de hoy o anteriores.
export default function ListaCitas({ citas, vacio, acciones }) {
  if (!citas.length) return <p className="text-neutral-600">{vacio}</p>;
  const hoy = hoyISO();
  return (
    <ul>
      {citas.map((c) => {
        const abierta = c.estado === "pendiente" || c.estado === "en curso";
        return (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 py-3">
            <div>
              <strong>{c.fecha.slice(5)} {horaBogota(c.inicio)} · {c.cliente}</strong>
              <p>
                {c.servicio} · {pesos(c.precio)} · {etiquetaEstado(c.estado)}
                {c.telefono && <> · <a className="text-oro-oscuro underline" href={"tel:+57" + c.telefono}>{c.telefono}</a></>}
              </p>
            </div>
            {acciones && abierta && c.fecha <= hoy && (
              <div className="flex flex-wrap gap-2">
                {c.estado === "pendiente" && !c.llego_en && (
                  <Boton secundario className={compacto} disabled={acciones.ocupado} onClick={() => acciones.llego(c)}>Llegó</Boton>
                )}
                {c.estado === "pendiente" && (
                  <Boton secundario className={compacto} disabled={acciones.ocupado} onClick={() => acciones.iniciar(c)}>Iniciar</Boton>
                )}
                <Boton className={compacto} disabled={acciones.ocupado} onClick={() => acciones.completar(c)}>Completar</Boton>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
