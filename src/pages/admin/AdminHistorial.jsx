import { useState } from "react";
import { listarHistorial } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { fechaHora } from "../../utils/fechas";
import { pesos } from "../../utils/formato";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, th, td } from "../../components/admin/estilos";

const CAMPOS = { estado: "Estado", barbero: "Barbero", fecha: "Fecha", hora: "Hora", servicio: "Servicio", precio: "Precio", cliente: "Cliente", telefono: "Celular", motivo_cancelacion: "Motivo" };
const valor = (k, v) => (v == null || v === "" ? "—" : k === "precio" ? pesos(v) : k === "estado" && v === "no asistio" ? "no asistió" : String(v));
const OPERACION = { INSERT: "Creó", UPDATE: "Modificó", DELETE: "Eliminó" };

// Texto de lo que cambió en un registro de auditoría.
export function describir(r) {
  const a = r.antes || {}, d = r.despues || {};
  if (r.operacion === "INSERT") return d.servicio + " · " + d.fecha + " " + d.hora + " · " + d.barbero;
  if (r.operacion === "DELETE") return "Se eliminó: " + a.servicio + " · " + a.fecha + " " + a.hora + " (" + valor("estado", a.estado) + ")";
  return Object.keys(CAMPOS).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(d[k])).map((k) => CAMPOS[k] + ": " + valor(k, a[k]) + " → " + valor(k, d[k])).join("; ") || "Cambio interno";
}

export default function AdminHistorial() {
  const [op, setOp] = useState("");
  const [q, setQ] = useState("");
  const { datos, cargando, error } = useCargar(() => listarHistorial(op), [op]);
  const t = q.trim().toLowerCase();
  const lista = (datos || []).filter((r) => { const cl = (r.despues || {}).cliente || (r.antes || {}).cliente || ""; return !t || cl.toLowerCase().includes(t); });

  return (
    <section className={panel}>
      <h2 className="mb-1 text-xl font-bold text-oro">Historial de cambios</h2>
      <p className="mb-3 text-sm text-stone-400">Registro automático de quién creó, modificó o eliminó cada cita (últimos 300 movimientos).</p>
      <div className="mb-3 flex flex-wrap gap-3">
        <select aria-label="Operación" className={inp} value={op} onChange={(e) => setOp(e.target.value)}>
          <option value="">Todas las operaciones</option><option value="INSERT">Creó</option><option value="UPDATE">Modificó</option><option value="DELETE">Eliminó</option>
        </select>
        <input aria-label="Buscar cliente" className={inp} placeholder="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {cargando && !datos && <p className="text-stone-400">Cargando…</p>}
      {error && <Aviso aviso={{ tipo: "error", texto: "No se pudo cargar el historial." }} />}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr>{["Cuándo", "Quién", "Acción", "Cliente", "Detalle"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {datos && lista.length === 0 && <tr><td className={td + " text-stone-400"} colSpan={5}>No hay registros.</td></tr>}
            {lista.map((r) => (
              <tr key={r.id} className="border-t border-white/10">
                <td className={td}>{fechaHora(r.creado)}</td><td className={td}>{r.usuario || "—"}</td><td className={td}>{OPERACION[r.operacion] || r.operacion}</td>
                <td className={td}>{(r.despues || {}).cliente || (r.antes || {}).cliente || "—"}</td><td className={td}>{describir(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
