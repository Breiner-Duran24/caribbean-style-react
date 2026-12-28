import { useEffect, useState } from "react";
import { cambiarEstado, cambiarBarbero, reprogramarCita, marcarLlegada, marcarInasistencia, cancelarCita, eliminarCita, mensajeAdminCompleto } from "../../services/adminService";
import { horasDisponibles } from "../../services/citasService";
import { pesos } from "../../utils/formato";
import { hm } from "../../utils/fechas";
import { motivoValido } from "../../utils/validaciones";
import { panel, inp, btn, btnSec, btnPeligro } from "./estilos";

const ESTADOS = ["pendiente", "en curso", "completada"];

// Panel de detalle de una cita con todas las acciones del administrador.
export default function DetalleCita({ cita: c, barberos, onCerrar, onHecho }) {
  const [motivo, setMotivo] = useState("");
  const [fecha, setFecha] = useState(c.fecha);
  const [hora, setHora] = useState("");
  const [horas, setHoras] = useState([]);
  const [seguro, setSeguro] = useState(false);
  const cerrada = c.estado === "cancelada" || c.estado === "no asistio";

  useEffect(() => {
    if (c.estado !== "pendiente" || !c.servicio_id) return;
    horasDisponibles({ fecha, servicioId: c.servicio_id, barberoId: c.barbero_id })
      .then((h) => { const con = [...new Set([...(fecha === c.fecha ? [hm(c.inicio)] : []), ...h])].sort(); setHoras(con); setHora((p) => (con.includes(p) ? p : con[0] || "")); })
      .catch(() => setHoras([]));
  }, [fecha, c]);

  async function ejecutar(fn, okTxt) {
    try { await fn(); onHecho({ tipo: "ok", texto: okTxt }); }
    catch (e) { onHecho({ tipo: "error", texto: mensajeAdminCompleto(e) }, false); }
  }
  function confirmarCancelar() {
    if (!motivoValido(motivo)) return onHecho({ tipo: "error", texto: "Escribe el motivo de la cancelación (mínimo 8 letras)." }, false);
    ejecutar(() => cancelarCita(c.id, motivo.trim()), "Cita cancelada.");
  }

  return (
    <section className={panel + " border-oro"} aria-label="Detalle de la cita">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-oro">Cita de {c.cliente}</h2>
          <p className="text-stone-300">
            {c.servicio} · {pesos(c.precio)} · {c.fecha} {hm(c.inicio)}–{hm(c.fin)} ·{" "}
            {c.telefono ? <a className="text-oro" href={"tel:+57" + c.telefono}>{c.telefono}</a> : "sin celular"}
          </p>
        </div>
        <button className={btnSec} onClick={onCerrar}>Cerrar</button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-stone-300">Estado
          {cerrada ? <p className="mt-1 font-semibold text-white">{c.estado === "no asistio" ? "no asistió" : c.estado}</p> : (
            <select className={inp + " mt-1 block w-full"} value={c.estado} onChange={(e) => ejecutar(() => cambiarEstado(c.id, e.target.value), "Estado actualizado.")}>
              {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          )}
        </label>
        <label className="text-sm text-stone-300">Barbero
          {cerrada ? <p className="mt-1 font-semibold text-white">{c.barbero}</p> : (
            <select className={inp + " mt-1 block w-full"} value={c.barbero_id || ""} onChange={(e) => e.target.value && ejecutar(() => cambiarBarbero(c.id, e.target.value), "Barbero cambiado.")}>
              {!c.barbero_id && <option value="">Sin asignar</option>}
              {barberos.filter((b) => b.activo).map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select>
          )}
        </label>
      </div>

      {c.estado === "pendiente" && (
        <div className="mt-5">
          <h3 className="mb-2 font-bold text-oro">Reprogramar</h3>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm text-stone-300">Nueva fecha<input type="date" className={inp + " block"} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
            <label className="text-sm text-stone-300">Nueva hora
              <select aria-label="Nueva hora" className={inp + " block"} value={hora} onChange={(e) => setHora(e.target.value)}>
                {horas.length === 0 && <option value="">Sin horas libres</option>}
                {horas.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </label>
            <button className={btn} disabled={!hora} onClick={() => ejecutar(() => reprogramarCita(c.id, fecha, hora), "Cita reprogramada.")}>Reprogramar</button>
          </div>
        </div>
      )}

      {c.estado === "pendiente" && (
        <div className="mt-5">
          <p className="text-sm text-stone-400">{c.llego_en ? "El cliente llegó a las " + hm(c.llego_en) + "." : "Aún no se ha marcado la llegada del cliente."}</p>
          {!c.llego_en && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={btnSec} onClick={() => ejecutar(() => marcarLlegada(c.id), "Llegada registrada.")}>Cliente llegó</button>
              {Date.now() >= new Date(c.inicio).getTime() && <button className={btnSec} onClick={() => ejecutar(() => marcarInasistencia(c.id), "Inasistencia registrada.")}>No llegó (inasistencia)</button>}
            </div>
          )}
        </div>
      )}

      {(c.estado === "pendiente" || c.estado === "en curso") && (
        <div className="mt-5">
          <h3 className="mb-2 font-bold text-oro">Cancelar cita</h3>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Motivo de la cancelación" className={inp + " w-72"} maxLength={200} placeholder="Motivo de la cancelación (obligatorio)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            <button className={btnPeligro} onClick={confirmarCancelar}>Cancelar cita</button>
          </div>
        </div>
      )}
      {c.estado === "cancelada" && <p className="mt-4 text-sm text-stone-400">Cancelada por {c.cancelada_por || "—"}. Motivo: {c.motivo_cancelacion || "—"}</p>}

      <div className="mt-5">
        <button className={btnPeligro} onClick={() => (seguro ? ejecutar(() => eliminarCita(c.id), "Cita eliminada (queda en el historial).") : setSeguro(true))}>
          {seguro ? "¿Seguro? Toca de nuevo para eliminar" : "Eliminar cita"}
        </button>
      </div>
    </section>
  );
}
