import { useEffect, useState } from "react";
import { cargarDatosAgenda } from "../../services/adminService";
import { listarTodosBarberos } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { hoyISO, pesos } from "../../utils/formato";
import { NDIA, mins, hm, rangoPeriodo, sumarDias, diaSemana, bloqueo } from "../../utils/fechas";
import { esMuerta } from "../../utils/estadisticas";
import Aviso from "../../components/admin/Aviso";
import DetalleCita from "../../components/admin/DetalleCita";
import { panel, inp, btnSec } from "../../components/admin/estilos";

const COLOR = {
  pendiente: "border-amber-400/60 bg-amber-400/15 text-amber-200",
  "en curso": "border-sky-400/60 bg-sky-400/15 text-sky-200",
  completada: "border-green-400/60 bg-green-400/15 text-green-200",
  cancelada: "border-red-400/60 bg-red-400/10 text-red-300 line-through",
  "no asistio": "border-stone-400/60 bg-stone-400/10 text-stone-300",
};

function Chip({ c, extra = "", onClick }) {
  return (
    <button onClick={() => onClick(c)} className={"block w-full rounded-lg border px-2 py-1 text-left text-xs " + COLOR[c.estado]}>
      {hm(c.inicio)} {c.cliente} · {c.servicio}{extra}
    </button>
  );
}

function Stat({ t, v }) {
  return <div className="rounded-2xl border border-oro/30 bg-white/5 p-4 text-center"><p className="text-3xl font-bold text-oro">{v}</p><p className="text-sm text-stone-300">{t}</p></div>;
}

export default function AdminAgenda() {
  const [vista, setVista] = useState("dia");
  const [fecha, setFecha] = useState(hoyISO());
  const [filtro, setFiltro] = useState("");
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [sel, setSel] = useState(null);
  const [a, z] = rangoPeriodo(vista, fecha);

  const barberos = useCargar(listarTodosBarberos, [version]);
  const datos = useCargar(() => cargarDatosAgenda(a, z), [a, z, version]);

  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setVersion((v) => v + 1); }, 20000);
    return () => clearInterval(t);
  }, []);

  const activos = (barberos.datos || []).filter((b) => b.activo);
  const D = datos.datos || { citas: [], horarios: [], descansos: [], libres: [] };
  const citas = D.citas;
  const vivas = citas.filter((c) => (!filtro || c.barbero_id === filtro) && !esMuerta(c));
  const hechas = vivas.filter((c) => c.estado === "completada");
  const titulo = vista === "dia" ? fecha : vista === "semana" ? a + " a " + z : fecha.slice(0, 7);
  const mover = (n) => setFecha(vista === "mes" ? new Date(new Date(fecha.slice(0, 7) + "-15T12:00").setMonth(new Date(fecha.slice(0, 7) + "-15T12:00").getMonth() + n)).toISOString().slice(0, 10) : sumarDias(fecha, vista === "semana" ? 7 * n : n));

  function tras(av, cerrar = true) {
    setAviso(av);
    if (cerrar && av.tipo === "ok") setSel(null);
    setVersion((v) => v + 1);
  }

  function vistaDia() {
    const cols = [...activos];
    if (citas.some((c) => !c.barbero_id)) cols.push({ id: null, nombre: "Sin asignar" });
    const filas = [];
    for (let m = 555; m <= 1185; m += 30) filas.push(m);
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" style={{ minWidth: 80 + cols.length * 170 }}>
          <thead><tr><th className="p-2 text-left text-stone-400">Hora</th>{cols.map((b) => <th key={b.id || "sin"} className="p-2 text-left text-oro">{b.nombre}</th>)}</tr></thead>
          <tbody>
            {filas.map((m) => (
              <tr key={m} className="border-t border-white/10">
                <td className="p-2 text-stone-400">{String(Math.floor(m / 60)).padStart(2, "0")}:{String(m % 60).padStart(2, "0")}</td>
                {cols.map((b) => {
                  const cs = citas.filter((x) => x.barbero_id === b.id && mins(hm(x.inicio)) < m + 30 && mins(hm(x.fin)) > m);
                  const c = cs.find((x) => !esMuerta(x)) || cs[0];
                  if (c) {
                    return <td key={b.id || "sin"} className="p-1">{mins(hm(c.inicio)) >= m ? <Chip c={c} onClick={setSel} /> : <span className="block text-center text-stone-500">│</span>}</td>;
                  }
                  const q = b.id ? bloqueo({ barberoId: b.id, fecha, minutos: m, horarios: D.horarios, descansos: D.descansos, libres: D.libres }) : "";
                  return <td key={b.id || "sin"} className={"p-2 text-xs " + (q ? "bg-white/5 text-stone-500" : "text-stone-600")}>{q || "Libre"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function vistaSemana() {
    const lista = citas.filter((c) => !filtro || c.barbero_id === filtro);
    return (
      <div className="grid gap-3 md:grid-cols-7">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const dia = sumarDias(a, i);
          return (
            <div key={dia} className="rounded-xl border border-white/10 p-2">
              <p className="mb-2 text-sm font-bold text-oro">{NDIA[diaSemana(dia)].slice(0, 3)} {dia.slice(8)}</p>
              <div className="space-y-1">{lista.filter((c) => c.fecha === dia).map((c) => <Chip key={c.id} c={c} extra={filtro ? "" : " · " + c.barbero} onClick={setSel} />)}</div>
            </div>
          );
        })}
      </div>
    );
  }

  function vistaMes() {
    const lista = citas.filter((c) => !filtro || c.barbero_id === filtro);
    const huecos = (diaSemana(a) + 6) % 7;
    const dias = [];
    for (let d = a; d <= z; d = sumarDias(d, 1)) dias.push(d);
    return (
      <div className="grid grid-cols-7 gap-2">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((n) => <p key={n} className="text-center text-xs text-stone-400">{n}</p>)}
        {Array.from({ length: huecos }).map((_, i) => <span key={"h" + i} />)}
        {dias.map((d) => {
          const cs = lista.filter((c) => c.fecha === d);
          const n = (e) => cs.filter((c) => c.estado === e).length;
          return (
            <button key={d} onClick={() => { setFecha(d); setVista("dia"); }} className="rounded-xl border border-white/10 p-2 text-left text-xs hover:border-oro">
              <b className="text-base text-oro">{+d.slice(8)}</b><br />● {n("pendiente")} pend.<br />● {n("completada")} compl.<br />● {n("cancelada")} canc.
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat t="Reservas activas" v={vivas.length} />
        <Stat t="En curso" v={vivas.filter((c) => c.estado === "en curso").length} />
        <Stat t="Terminadas" v={hechas.length} />
        <Stat t="Ingresos" v={pesos(hechas.reduce((t, c) => t + c.precio, 0))} />
      </div>

      <Aviso aviso={aviso} />
      {sel && <DetalleCita key={sel.id + sel.estado + sel.barbero_id + sel.inicio} cita={sel} barberos={barberos.datos || []} onCerrar={() => setSel(null)} onHecho={tras} />}

      <section className={panel}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold text-oro">Agenda</h2>
          {["dia", "semana", "mes"].map((v) => (
            <button key={v} onClick={() => setVista(v)} className={"rounded-full border px-4 py-1.5 text-sm " + (vista === v ? "border-oro bg-oro font-bold text-black" : "border-oro/50 text-oro")}>{v === "dia" ? "Día" : v === "semana" ? "Semana" : "Mes"}</button>
          ))}
          <button className={btnSec} onClick={() => mover(-1)} aria-label="Anterior">‹</button>
          <b>{titulo}</b>
          <button className={btnSec} onClick={() => mover(1)} aria-label="Siguiente">›</button>
          <input type="date" aria-label="Fecha" className={inp} value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
          <select aria-label="Barbero" className={inp} value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos los barberos</option>
            {activos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </div>
        {datos.cargando && !datos.datos && <p className="text-stone-400">Cargando…</p>}
        {datos.error && <Aviso aviso={{ tipo: "error", texto: "No se pudo cargar la agenda." }} />}
        {vista === "dia" ? vistaDia() : vista === "semana" ? vistaSemana() : vistaMes()}
        {vista === "dia" && <p className="mt-3 text-sm text-stone-400">Las celdas grises son horas fuera de horario, almuerzo o día libre. Toca una cita para ver su detalle.</p>}
      </section>

      <section className={panel}>
        <h2 className="mb-3 text-lg font-bold text-oro">Equipo</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {activos.map((b) => {
            const mias = citas.filter((c) => c.barbero_id === b.id && !esMuerta(c));
            const ocupado = mias.some((c) => c.estado === "en curso");
            return (
              <div key={b.id} className="rounded-xl border border-white/10 p-4">
                <p className="font-bold">{b.nombre} <span className={"ml-2 rounded-full px-2 py-0.5 text-xs " + (ocupado ? "bg-amber-400/20 text-amber-200" : "bg-green-400/20 text-green-200")}>{ocupado ? "Ocupado" : "Libre"}</span></p>
                <p className="text-sm text-stone-300">{mias.length} reservas · {mias.filter((c) => c.estado === "completada").length} terminadas · {mias.filter((c) => c.estado === "pendiente").length} pendientes</p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
