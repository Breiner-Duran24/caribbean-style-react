import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useCargar } from "../../hooks/useCargar";
import { listarMisCitas, cambiarEstadoCita, registrarLlegada, mensajeBarbero, resumir } from "../../services/barberoService";
import { hoyISO, pesos } from "../../utils/formato";
import Aviso from "../../components/admin/Aviso";
import { panel, btn, btnSec, th, td } from "../../components/admin/estilos";

const hora = (c) => new Date(c.inicio).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", timeZone: "America/Bogota" });

function Contador({ titulo, valor }) {
  return (
    <div className="rounded-2xl border border-oro/30 bg-white/5 p-4 text-center">
      <p className="text-3xl font-bold text-oro">{valor}</p>
      <p className="text-sm text-stone-300">{titulo}</p>
    </div>
  );
}

function Lista({ citas, acciones, vacio, hoy, onAccion }) {
  if (citas.length === 0) return <p className="text-stone-400">{vacio}</p>;
  return (
    <ul className="divide-y divide-white/10">
      {citas.map((c) => {
        const puede = acciones && c.fecha <= hoy && (c.estado === "pendiente" || c.estado === "en curso");
        return (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-semibold">{c.fecha.slice(5)} {hora(c)} · {c.cliente}</p>
              <p className="text-sm text-stone-300">
                {c.servicio} · {pesos(c.precio)} · {c.estado} ·{" "}
                <a className="text-oro" href={"tel:+57" + c.telefono}>{c.telefono}</a>
              </p>
            </div>
            {puede && (
              <div className="flex gap-2">
                {c.estado === "pendiente" && !c.llego_en && <button className={btnSec} onClick={() => onAccion(() => registrarLlegada(c.id), "Llegada registrada.")}>Llegó</button>}
                {c.estado === "pendiente" && <button className={btnSec} onClick={() => onAccion(() => cambiarEstadoCita(c.id, "en curso"), "Cita iniciada.")}>Iniciar</button>}
                <button className={btn} onClick={() => onAccion(() => cambiarEstadoCita(c.id, "completada"), "Cita completada.")}>Completar</button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function MiAgenda() {
  const { perfil } = useAuth();
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const { datos, cargando, error } = useCargar(listarMisCitas, [version]);

  // Se actualiza sola cada 20 segundos mientras la pestaña esté visible.
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setVersion((v) => v + 1); }, 20000);
    return () => clearInterval(t);
  }, []);

  async function accion(fn, okTxt) {
    try { await fn(); setAviso({ tipo: "ok", texto: okTxt }); }
    catch (e) { setAviso({ tipo: "error", texto: mensajeBarbero(e) }); }
    setVersion((v) => v + 1);
  }

  const hoy = hoyISO();
  const r = resumir(datos || [], hoy);

  return (
    <div>
      <h1 className="text-2xl font-bold text-oro">Mi agenda</h1>
      <p className="mb-5 text-stone-300">{perfil && perfil.nombre ? "Barbero: " + perfil.nombre : ""}</p>
      <Aviso aviso={aviso} />
      {cargando && !datos && <p className="text-stone-400">Cargando…</p>}
      {error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar tus citas." }} />}

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Contador titulo="Citas hoy" valor={r.hoy.length} />
        <Contador titulo="Pendientes" valor={r.pendientes} />
        <Contador titulo="En curso" valor={r.enCurso} />
        <Contador titulo="Terminadas" valor={r.terminadas.length} />
      </div>

      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Hoy</h2>
        <Lista citas={r.hoy} acciones hoy={hoy} vacio="No tienes citas hoy." onAccion={accion} />
      </section>
      {r.atrasadas.length > 0 && (
        <section className={panel}>
          <h2 className="mb-1 text-lg font-bold text-oro">Pendientes de días anteriores</h2>
          <p className="mb-2 text-sm text-stone-400">Citas que no se cerraron. Márcalas como completadas si se atendieron; si el cliente no llegó, avisa al administrador.</p>
          <Lista citas={r.atrasadas} acciones hoy={hoy} vacio="" onAccion={accion} />
        </section>
      )}
      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Próximas</h2>
        <Lista citas={r.proximas} hoy={hoy} vacio="No tienes citas próximas." onAccion={accion} />
      </section>

      <section className={panel}>
        <h2 className="mb-1 text-lg font-bold text-oro">Mis estadísticas</h2>
        <p className="mb-3 text-stone-300">{r.terminadas.length} terminados · {pesos(r.totalGenerado)} generados</p>
        {r.porServicio.length === 0 ? <p className="text-stone-400">Aún no has terminado servicios.</p> : (
          <table className="w-full">
            <thead><tr><th className={th}>Servicio</th><th className={th}>Cantidad</th><th className={th}>Total</th></tr></thead>
            <tbody>{r.porServicio.map((s) => <tr key={s.servicio} className="border-t border-white/10"><td className={td}>{s.servicio}</td><td className={td}>{s.cantidad}</td><td className={td}>{pesos(s.total)}</td></tr>)}</tbody>
          </table>
        )}
      </section>

      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Terminadas (últimas 50)</h2>
        <Lista citas={r.terminadas.slice().reverse().slice(0, 50)} hoy={hoy} vacio="Aún no has terminado servicios." onAccion={accion} />
      </section>
      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Canceladas e inasistencias</h2>
        <Lista citas={r.canceladas.slice().reverse().slice(0, 50)} hoy={hoy} vacio="No tienes citas canceladas ni inasistencias." onAccion={accion} />
      </section>
    </div>
  );
}
