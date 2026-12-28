import { pesos } from "../utils/formato";
import Boton from "./Boton";

export default function ServicioCard({ servicio, onReservar }) {
  return (
    <article className="rounded-2xl bg-white p-5 text-neutral-900">
      <h3 className="text-lg font-bold">{servicio.nombre}</h3>
      <p className="text-neutral-600">{servicio.duracion_min} min</p>
      <p className="text-xl font-bold text-oro-oscuro">{pesos(servicio.precio)}</p>
      <Boton onClick={() => onReservar(servicio)}>Reservar</Boton>
    </article>
  );
}
