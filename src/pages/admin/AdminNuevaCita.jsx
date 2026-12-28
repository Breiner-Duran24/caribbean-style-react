import { useEffect, useState } from "react";
import { listarTodosServicios, listarTodosBarberos, crearCitaAdmin, mensajeAdminCompleto } from "../../services/adminService";
import { horasDisponibles } from "../../services/citasService";
import { useCargar } from "../../hooks/useCargar";
import { hoyISO, pesos } from "../../utils/formato";
import { limpiarNombre, limpiarTelefono, nombreValido, telefonoValido } from "../../utils/validaciones";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, btn } from "../../components/admin/estilos";

export default function AdminNuevaCita() {
  const servicios = useCargar(listarTodosServicios);
  const barberos = useCargar(listarTodosBarberos);
  const [f, setF] = useState({ nombre: "", telefono: "", servicioId: "", barberoId: "", fecha: hoyISO(), hora: "", acepta: false });
  const [horas, setHoras] = useState([]);
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const activos = (servicios.datos || []).filter((s) => s.activo);
  const bActivos = (barberos.datos || []).filter((b) => b.activo);

  useEffect(() => {
    setF((p) => ({ ...p, servicioId: p.servicioId || String(activos[0]?.id ?? ""), barberoId: p.barberoId || bActivos[0]?.id || "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicios.datos, barberos.datos]);

  useEffect(() => {
    if (!f.servicioId || !f.barberoId || !f.fecha) return;
    horasDisponibles({ fecha: f.fecha, servicioId: Number(f.servicioId), barberoId: f.barberoId })
      .then((h) => { setHoras(h); setF((p) => ({ ...p, hora: h.includes(p.hora) ? p.hora : h[0] || "" })); })
      .catch(() => setHoras([]));
  }, [f.servicioId, f.barberoId, f.fecha]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const error = (texto) => setAviso({ tipo: "error", texto });

  async function enviar(e) {
    e.preventDefault();
    const n = f.nombre.trim();
    if (!nombreValido(n) && !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{2,40}$/.test(n)) return error("Escribe el nombre del cliente (solo letras).");
    if (f.telefono && !f.acepta) return error("Marca que el cliente autorizó el tratamiento de sus datos, o deja el celular vacío.");
    if (f.telefono && !telefonoValido(f.telefono)) return error("El celular debe tener 10 números y empezar por 3, o déjalo vacío.");
    if (!f.hora || !f.fecha || !f.barberoId) return error("Elige barbero, día y hora.");
    setEnviando(true);
    try {
      await crearCitaAdmin({ cliente: n, telefono: f.telefono, servicioId: Number(f.servicioId), barberoId: f.barberoId, fecha: f.fecha, hora: f.hora, acepta: f.acepta });
      setAviso({ tipo: "ok", texto: "Cita registrada." });
      setF({ ...f, nombre: "", telefono: "", acepta: false });
    } catch (err) { error(mensajeAdminCompleto(err)); }
    finally { setEnviando(false); }
  }

  return (
    <section className={panel}>
      <h2 className="mb-1 text-xl font-bold text-oro">Nueva cita</h2>
      <p className="mb-4 text-sm text-stone-400">Para clientes que llegan sin reserva o piden cita por llamada. Respeta el horario, el almuerzo y los días libres del barbero.</p>
      <Aviso aviso={aviso} />
      <form onSubmit={enviar} noValidate className="grid gap-4 md:grid-cols-2">
        <label className="text-sm text-stone-300">Nombre del cliente<input className={inp + " mt-1 block w-full"} value={f.nombre} onChange={(e) => setF({ ...f, nombre: limpiarNombre(e.target.value) })} /></label>
        <label className="text-sm text-stone-300">Celular (opcional)<input inputMode="numeric" className={inp + " mt-1 block w-full"} value={f.telefono} onChange={(e) => setF({ ...f, telefono: limpiarTelefono(e.target.value) })} /></label>
        <label className="text-sm text-stone-300">Servicio
          <select className={inp + " mt-1 block w-full"} value={f.servicioId} onChange={set("servicioId")}>{activos.map((s) => <option key={s.id} value={s.id}>{s.nombre} · {pesos(s.precio)} · {s.duracion_min} min</option>)}</select>
        </label>
        <label className="text-sm text-stone-300">Barbero
          <select className={inp + " mt-1 block w-full"} value={f.barberoId} onChange={set("barberoId")}>{bActivos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select>
        </label>
        <label className="text-sm text-stone-300">Fecha<input type="date" min={hoyISO()} className={inp + " mt-1 block w-full"} value={f.fecha} onChange={set("fecha")} /></label>
        <label className="text-sm text-stone-300">Hora
          <select className={inp + " mt-1 block w-full"} value={f.hora} onChange={set("hora")}>
            {horas.length === 0 && <option value="">No hay horas disponibles</option>}
            {horas.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </label>
        <label className="flex items-start gap-2 text-sm text-stone-300 md:col-span-2">
          <input type="checkbox" className="mt-1" checked={f.acepta} onChange={set("acepta")} />
          El cliente autorizó el tratamiento de sus datos personales (obligatorio si das su celular).
        </label>
        <div><button type="submit" className={btn} disabled={enviando}>Registrar cita</button></div>
      </form>
    </section>
  );
}
