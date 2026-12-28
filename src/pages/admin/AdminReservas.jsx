import { useState } from "react";
import { listarCitas, listarTodosBarberos } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { hoyISO, pesos } from "../../utils/formato";
import { sumarDias, hm } from "../../utils/fechas";
import Aviso from "../../components/admin/Aviso";
import DetalleCita from "../../components/admin/DetalleCita";
import { panel, inp, btnSec, th, td } from "../../components/admin/estilos";

export default function AdminReservas() {
  const [desde, setDesde] = useState(hoyISO());
  const [hasta, setHasta] = useState(sumarDias(hoyISO(), 7));
  const [estado, setEstado] = useState("");
  const [barberoId, setBarberoId] = useState("");
  const [q, setQ] = useState("");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [sel, setSel] = useState(null);
  const barberos = useCargar(listarTodosBarberos);
  const citas = useCargar(() => listarCitas({ desde, hasta, estado, barberoId }), [desde, hasta, estado, barberoId, version]);
  const t = q.trim().toLowerCase();
  const lista = (citas.datos || []).filter((c) => !t || (c.cliente + " " + (c.telefono || "")).toLowerCase().includes(t));

  function tras(av, cerrar = true) { setAviso(av); if (cerrar && av.tipo === "ok") setSel(null); setVersion((v) => v + 1); }

  return (
    <>
      <Aviso aviso={aviso} />
      {sel && <DetalleCita key={sel.id + sel.estado + sel.barbero_id + sel.inicio} cita={sel} barberos={barberos.datos || []} onCerrar={() => setSel(null)} onHecho={tras} />}
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold text-oro">Reservas</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-stone-300">Desde<input type="date" className={inp + " block"} value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
          <label className="text-sm text-stone-300">Hasta<input type="date" className={inp + " block"} value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
          <label className="text-sm text-stone-300">Estado
            <select className={inp + " block"} value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="">Todos</option>
              {["pendiente", "en curso", "completada", "cancelada", "no asistio"].map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </label>
          <label className="text-sm text-stone-300">Barbero
            <select className={inp + " block"} value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
              <option value="">Todos</option>
              {(barberos.datos || []).map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select>
          </label>
          <label className="text-sm text-stone-300">Buscar<input aria-label="Buscar cliente" className={inp + " block"} placeholder="Nombre o celular" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        </div>
        <p className="mt-3 text-sm text-stone-400">{lista.length} reserva(s)</p>
        {citas.cargando && !citas.datos && <p className="text-stone-400">Cargando…</p>}
        {citas.error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar las reservas." }} />}
        {!citas.cargando && !citas.error && lista.length === 0 && <p className="mt-2 rounded-xl border border-dashed border-oro/30 p-6 text-center text-stone-300">No hay reservas en estas fechas.</p>}
        {lista.length > 0 && (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full">
              <thead><tr>{["Fecha", "Hora", "Cliente", "Celular", "Servicio", "Precio", "Barbero", "Estado", "Origen", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id} className="border-t border-white/10">
                    <td className={td}>{c.fecha}</td><td className={td}>{hm(c.inicio)}</td><td className={td}>{c.cliente}</td><td className={td}>{c.telefono || "—"}</td>
                    <td className={td}>{c.servicio}</td><td className={td}>{pesos(c.precio)}</td><td className={td}>{c.barbero}</td>
                    <td className={td}>{c.estado === "no asistio" ? "no asistió" : c.estado}</td><td className={td}>{c.origen}</td>
                    <td className={td}><button className={btnSec} onClick={() => setSel(c)}>Ver</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
