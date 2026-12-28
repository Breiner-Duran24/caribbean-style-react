import { useState } from "react";
import { leerConfiguracion, guardarConfiguracion, procesarInasistencias, cargarCancelaciones, marcarLlegada, marcarInasistencia, mensajeAdminCompleto } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { hoyISO } from "../../utils/formato";
import { hm, fechaHora } from "../../utils/fechas";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, btn, btnSec, th, td } from "../../components/admin/estilos";

async function cargar() {
  const cfg = await leerConfiguracion();
  if (cfg.cancelacion_automatica === "true") await procesarInasistencias();
  return { cfg, ...(await cargarCancelaciones(hoyISO())) };
}

function Tabla({ cols, filas, vacio }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead><tr>{cols.map((c) => <th key={c} className={th}>{c}</th>)}</tr></thead>
        <tbody>
          {filas.length === 0 && <tr><td className={td + " text-stone-400"} colSpan={cols.length}>{vacio}</td></tr>}
          {filas.map((f, i) => <tr key={i} className="border-t border-white/10">{f.map((v, j) => <td key={j} className={td}>{v}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminCancelaciones() {
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [tol, setTol] = useState(null);
  const [auto, setAuto] = useState(null);
  const { datos, cargando, error } = useCargar(cargar, [version]);
  const cfg = datos ? datos.cfg : { tolerancia_min: "5", cancelacion_automatica: "false" };
  const tolerancia = tol ?? cfg.tolerancia_min;
  const automatica = auto ?? cfg.cancelacion_automatica === "true";

  async function guardar() {
    const t = Number(tolerancia);
    if (!(t >= 1 && t <= 120)) return setAviso({ tipo: "error", texto: "La tolerancia debe estar entre 1 y 120 minutos." });
    try { await guardarConfiguracion(t, automatica); setAviso({ tipo: "ok", texto: "Configuración guardada." }); setTol(null); setAuto(null); setVersion((v) => v + 1); }
    catch { setAviso({ tipo: "error", texto: "No se pudo guardar la configuración." }); }
  }
  async function accion(fn, okTxt) {
    try { await fn(); setAviso({ tipo: "ok", texto: okTxt }); } catch (e) { setAviso({ tipo: "error", texto: mensajeAdminCompleto(e) }); }
    setVersion((v) => v + 1);
  }

  const limite = Date.now() - Number(cfg.tolerancia_min) * 60000;
  const posibles = datos ? datos.pendientes.filter((c) => !c.llego_en && new Date(c.inicio).getTime() < limite) : [];

  return (
    <>
      <Aviso aviso={aviso} />
      {cargando && !datos && <p className="text-stone-400">Cargando…</p>}
      {error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar las cancelaciones." }} />}
      <section className={panel}>
        <h2 className="mb-2 text-xl font-bold text-oro">Política de inasistencias</h2>
        <p className="mb-3 text-sm text-stone-300">Pasados {cfg.tolerancia_min} minutos de la hora agendada sin que llegue el cliente, la cita {cfg.cancelacion_automatica === "true" ? "se cancela automáticamente." : "puede cancelarse."}</p>
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm text-stone-300">Tolerancia (minutos)<input type="number" min="1" max="120" className={inp + " block w-28"} value={tolerancia} onChange={(e) => setTol(e.target.value)} /></label>
          <label className="flex items-center gap-2 text-sm text-stone-300"><input type="checkbox" checked={automatica} onChange={(e) => setAuto(e.target.checked)} /> Cancelar automáticamente</label>
          <button className={btn} onClick={guardar}>Guardar</button>
        </div>
      </section>
      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Posibles inasistencias</h2>
        {posibles.length === 0 && <p className="text-stone-400">No hay posibles inasistencias.</p>}
        {posibles.map((c) => (
          <div key={c.id} className="border-b border-white/10 py-3">
            <p className="font-semibold">{c.fecha} {hm(c.inicio)} · {c.cliente}</p>
            <p className="text-sm text-stone-300">{c.servicio} · {c.barbero}</p>
            <div className="mt-2 flex gap-2">
              <button className={btnSec} onClick={() => accion(() => marcarLlegada(c.id), "Llegada registrada.")}>Llegó</button>
              <button className={btnSec} onClick={() => accion(() => marcarInasistencia(c.id), "Inasistencia registrada.")}>No llegó</button>
            </div>
          </div>
        ))}
      </section>
      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Cancelaciones</h2>
        <Tabla cols={["Cancelada", "Cliente", "Cita", "Servicio", "Barbero", "Motivo", "Por"]} vacio="No hay cancelaciones."
          filas={(datos ? datos.canceladas : []).map((c) => [fechaHora(c.cancelada_en), c.cliente, c.fecha + " " + hm(c.inicio), c.servicio, c.barbero, c.motivo_cancelacion || "—", c.cancelada_por || "—"])} />
      </section>
      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Inasistencias</h2>
        <Tabla cols={["Registrada", "Cliente", "Celular", "Cita", "Servicio", "Barbero"]} vacio="No hay inasistencias registradas."
          filas={(datos ? datos.inasistencias : []).map((c) => [fechaHora(c.inasistencia_en), c.cliente, c.telefono || "—", c.fecha + " " + hm(c.inicio), c.servicio, c.barbero])} />
      </section>
    </>
  );
}
