import { useState } from "react";
import { citasDelPeriodo, listarTodosBarberos } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { hoyISO, pesos } from "../../utils/formato";
import { rangoPeriodo, NDIA, diaSemana } from "../../utils/fechas";
import { esMuerta, resumenDe, pct, porDia, porBarbero, porServicio } from "../../utils/estadisticas";
import { armarInforme, descargarPDF, descargarExcel } from "../../utils/informes";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, btn, btnSec, th, td } from "../../components/admin/estilos";

function Tarjeta({ t, v }) {
  return <div className="rounded-2xl border border-oro/30 bg-white/5 p-4"><p className="text-sm text-stone-300">{t}</p><p className="text-2xl font-bold text-oro">{v}</p></div>;
}

export default function AdminEstadisticas() {
  const [tipo, setTipo] = useState("dia");
  const [fecha, setFecha] = useState(hoyISO());
  const [aviso, setAviso] = useState(null);
  const [preparando, setPreparando] = useState("");
  const [a, z] = rangoPeriodo(tipo, fecha);
  const barberos = useCargar(listarTodosBarberos);
  const { datos, cargando, error } = useCargar(() => citasDelPeriodo(a, z), [a, z]);
  const L = datos || [];
  const R = resumenDe(L);
  const vivas = L.filter((c) => !esMuerta(c));
  const nombres = Object.fromEntries((barberos.datos || []).map((b) => [b.id, b.nombre]));
  const dias = porDia(L, a, z);
  const maxIng = Math.max(1, ...dias.map((d) => d.r.ing));

  async function descargar(formato) {
    if (!L.length) return setAviso({ tipo: "error", texto: "No hay datos en este periodo para descargar." });
    setPreparando(formato);
    try {
      const I = armarInforme({ tipo, desde: a, hasta: z, citas: L, nombres });
      await (formato === "pdf" ? descargarPDF(I) : descargarExcel(I));
    } catch { setAviso({ tipo: "error", texto: "No se pudo preparar el archivo. Intenta de nuevo." }); }
    setPreparando("");
  }

  return (
    <>
      <section className={panel}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-2 text-xl font-bold text-oro">Estadísticas</h2>
          {["dia", "semana", "mes"].map((v) => (
            <button key={v} onClick={() => setTipo(v)} className={"rounded-full border px-4 py-1.5 text-sm " + (tipo === v ? "border-oro bg-oro font-bold text-black" : "border-oro/50 text-oro")}>{v === "dia" ? "Día" : v === "semana" ? "Semana" : "Mes"}</button>
          ))}
          <input type="date" aria-label="Fecha" className={inp} value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
          <span className="text-stone-300">{a === z ? a : a + " a " + z}</span>
          <span className="ml-auto flex gap-2">
            <button className={btn} disabled={!!preparando} onClick={() => descargar("pdf")}>{preparando === "pdf" ? "Preparando…" : "PDF"}</button>
            <button className={btnSec} disabled={!!preparando} onClick={() => descargar("xlsx")}>{preparando === "xlsx" ? "Preparando…" : "Excel"}</button>
          </span>
        </div>
        <div className="mt-3"><Aviso aviso={aviso} /></div>
        {cargando && !datos && <p className="text-stone-400">Cargando…</p>}
        {error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar las estadísticas." }} />}
      </section>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tarjeta t="Total de reservas" v={R.total} /><Tarjeta t="Pendientes" v={R.pend} /><Tarjeta t="En curso" v={R.curso} /><Tarjeta t="Completadas" v={R.comp} />
        <Tarjeta t="Canceladas" v={R.canc} /><Tarjeta t="Inasistencias" v={R.ina} /><Tarjeta t="Cumplimiento general" v={pct(R.cumpl)} /><Tarjeta t="Ingresos (completadas)" v={pesos(R.ing)} />
        <Tarjeta t="Ticket promedio" v={pesos(R.comp ? Math.round(R.ing / R.comp) : 0)} />
        <Tarjeta t="Reservas en línea" v={vivas.filter((c) => c.origen === "web").length} />
        <Tarjeta t="Citas presenciales" v={vivas.filter((c) => c.origen === "presencial").length} />
      </div>

      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Por barbero</h2>
        <div className="overflow-x-auto"><table className="w-full">
          <thead><tr>{["Barbero", "Reservas", "Completadas", "Pendientes", "Canceladas", "Inasist.", "Cumplimiento", "Ingresos"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {L.length === 0 && <tr><td className={td + " text-stone-400"} colSpan={8}>Sin datos en este periodo.</td></tr>}
            {porBarbero(L, nombres).map((b) => <tr key={b.nombre} className="border-t border-white/10"><td className={td}>{b.nombre}</td><td className={td}>{b.r.total}</td><td className={td}>{b.r.comp}</td><td className={td}>{b.r.pend + b.r.curso}</td><td className={td}>{b.r.canc}</td><td className={td}>{b.r.ina}</td><td className={td}>{pct(b.r.cumpl)}</td><td className={td}>{pesos(b.r.ing)}</td></tr>)}
          </tbody>
        </table></div>
      </section>

      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Por día</h2>
        <div className="overflow-x-auto"><table className="w-full">
          <thead><tr>{["Día", "Reservas", "Completadas", "Canceladas", "Inasist.", "Ingresos", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {dias.map(({ fecha: d, r }) => (
              <tr key={d} className="border-t border-white/10">
                <td className={td}>{NDIA[diaSemana(d)].slice(0, 3)} {d.slice(5)}</td><td className={td}>{r.total}</td><td className={td}>{r.comp}</td><td className={td}>{r.canc}</td><td className={td}>{r.ina}</td><td className={td}>{pesos(r.ing)}</td>
                <td className={td + " w-1/4"}><div aria-hidden="true" className="h-2.5 min-w-0.5 rounded bg-oro" style={{ width: Math.round((r.ing * 100) / maxIng) + "%" }} /></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold text-oro">Servicios más pedidos</h2>
        {porServicio(L).length === 0 ? <p className="text-stone-400">Sin datos en este periodo.</p> : porServicio(L).map(([s, n]) => <p key={s}>{s}: {n}</p>)}
      </section>
    </>
  );
}
