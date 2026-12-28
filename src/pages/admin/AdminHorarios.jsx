import { useEffect, useState } from "react";
import { listarTodosBarberos, cargarHorariosBarbero, guardarHorarioBarbero, agregarDiaLibre, quitarDiaLibre, mensajeAdminCompleto } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { NDIA } from "../../utils/fechas";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, btn, btnSec } from "../../components/admin/estilos";

const ORDEN = [1, 2, 3, 4, 5, 6, 0];
const vacio = () => Object.fromEntries(ORDEN.map((w) => [w, { trabaja: false, inicio: "09:15", fin: "20:00" }]));

export default function AdminHorarios() {
  const barberos = useCargar(listarTodosBarberos);
  const activos = (barberos.datos || []).filter((b) => b.activo);
  const [barbero, setBarbero] = useState("");
  const [dias, setDias] = useState(vacio());
  const [alm, setAlm] = useState({ inicio: "", fin: "" });
  const [libres, setLibres] = useState([]);
  const [nueva, setNueva] = useState("");
  const [aviso, setAviso] = useState(null);

  useEffect(() => { if (!barbero && activos[0]) setBarbero(activos[0].id); }, [activos, barbero]);

  async function cargar(id) {
    try {
      const r = await cargarHorariosBarbero(id);
      const d = vacio();
      r.horarios.forEach((h) => { d[h.dia] = { trabaja: true, inicio: String(h.inicio).slice(0, 5), fin: String(h.fin).slice(0, 5) }; });
      setDias(d);
      setAlm(r.almuerzo ? { inicio: String(r.almuerzo.inicio).slice(0, 5), fin: String(r.almuerzo.fin).slice(0, 5) } : { inicio: "", fin: "" });
      setLibres(r.libres);
    } catch { setAviso({ tipo: "error", texto: "No se pudo cargar el horario." }); }
  }
  useEffect(() => { if (barbero) cargar(barbero); }, [barbero]);

  const cambiar = (w, k, v) => setDias({ ...dias, [w]: { ...dias[w], [k]: v } });

  async function guardar() {
    for (const w of ORDEN) {
      const d = dias[w];
      if (d.trabaja && (!d.inicio || !d.fin || d.inicio >= d.fin)) return setAviso({ tipo: "error", texto: "Revisa las horas de " + NDIA[w] + ": la salida debe ser después de la entrada." });
    }
    if ((alm.inicio || alm.fin) && (!alm.inicio || !alm.fin || alm.inicio >= alm.fin)) return setAviso({ tipo: "error", texto: "Revisa el almuerzo: debe terminar después de empezar." });
    try { await guardarHorarioBarbero(barbero, dias, alm.inicio ? alm : null); setAviso({ tipo: "ok", texto: "Horario guardado." }); cargar(barbero); }
    catch { setAviso({ tipo: "error", texto: "No se pudo guardar el horario." }); }
  }
  async function libre() {
    if (!nueva) return;
    try { await agregarDiaLibre(barbero, nueva); setNueva(""); setAviso({ tipo: "ok", texto: "Día libre agregado. Las citas que ya existan ese día no se cancelan solas." }); cargar(barbero); }
    catch (e) { setAviso({ tipo: "error", texto: mensajeAdminCompleto(e) }); }
  }

  return (
    <section className={panel}>
      <h2 className="mb-3 text-xl font-bold text-oro">Horarios de trabajo</h2>
      <Aviso aviso={aviso} />
      <label className="text-sm text-stone-300">Barbero
        <select className={inp + " mt-1 block"} value={barbero} onChange={(e) => setBarbero(e.target.value)}>{activos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select>
      </label>
      <div className="mt-4 space-y-2">
        {ORDEN.map((w) => (
          <div key={w} className="flex flex-wrap items-center gap-3">
            <input type="checkbox" aria-label={"Trabaja " + NDIA[w]} checked={dias[w].trabaja} onChange={(e) => cambiar(w, "trabaja", e.target.checked)} />
            <span className="w-28">{NDIA[w]}</span>
            <input type="time" aria-label={"Entrada " + NDIA[w]} className={inp} disabled={!dias[w].trabaja} value={dias[w].inicio} onChange={(e) => cambiar(w, "inicio", e.target.value)} />
            <span>a</span>
            <input type="time" aria-label={"Salida " + NDIA[w]} className={inp} disabled={!dias[w].trabaja} value={dias[w].fin} onChange={(e) => cambiar(w, "fin", e.target.value)} />
          </div>
        ))}
      </div>
      <h3 className="mb-2 mt-6 font-bold text-oro">Almuerzo (todos los días)</h3>
      <div className="flex flex-wrap items-center gap-3">
        <input type="time" aria-label="Almuerzo desde" className={inp} value={alm.inicio} onChange={(e) => setAlm({ ...alm, inicio: e.target.value })} />
        <span>a</span>
        <input type="time" aria-label="Almuerzo hasta" className={inp} value={alm.fin} onChange={(e) => setAlm({ ...alm, fin: e.target.value })} />
        <span className="text-sm text-stone-400">Déjalo vacío si no tiene almuerzo fijo.</span>
      </div>
      <button className={btn + " mt-5"} onClick={guardar}>Guardar horario</button>

      <h3 className="mb-2 mt-8 font-bold text-oro">Días libres</h3>
      <div className="flex flex-wrap items-center gap-3">
        <input type="date" aria-label="Nuevo día libre" className={inp} value={nueva} onChange={(e) => setNueva(e.target.value)} />
        <button className={btnSec} onClick={libre}>Agregar día libre</button>
      </div>
      <ul className="mt-3 space-y-1">
        {libres.map((l) => (
          <li key={l.fecha} className="flex items-center gap-3">{l.fecha}
            <button className={btnSec} onClick={async () => { await quitarDiaLibre(barbero, l.fecha); cargar(barbero); }}>Quitar</button>
          </li>
        ))}
        {libres.length === 0 && <li className="text-stone-400">Sin días libres programados.</li>}
      </ul>
    </section>
  );
}
