import { useState } from "react";
import { listarTodosServicios, crearServicio, guardarServicio, mensajeAdmin } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import { pesos } from "../../utils/formato";
import Aviso from "../../components/admin/Aviso";
import { panel, inp, btn, btnSec, th, td } from "../../components/admin/estilos";

function Fila({ s, onHecho, onAviso }) {
  const [f, setF] = useState({ nombre: s.nombre, precio: s.precio, duracion_min: s.duracion_min, activo: s.activo });
  async function guardar() {
    try {
      await guardarServicio(s.id, { nombre: f.nombre.trim(), precio: Number(f.precio), duracion_min: Number(f.duracion_min), activo: f.activo });
      onAviso({ tipo: "ok", texto: "Servicio guardado." }); onHecho();
    } catch (e) { onAviso({ tipo: "error", texto: mensajeAdmin(e) }); }
  }
  return (
    <tr className="border-t border-white/10">
      <td className={td}><input aria-label="Nombre" className={inp + " w-full"} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></td>
      <td className={td}><input aria-label="Precio" type="number" min="0" className={inp + " w-28"} value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value })} /><p className="text-xs text-stone-400">{pesos(f.precio || 0)}</p></td>
      <td className={td}><input aria-label="Duración" type="number" min="5" max="240" className={inp + " w-20"} value={f.duracion_min} onChange={(e) => setF({ ...f, duracion_min: e.target.value })} /> min</td>
      <td className={td}><label className="flex items-center gap-2"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activo</label></td>
      <td className={td}><button className={btnSec} onClick={guardar}>Guardar</button></td>
    </tr>
  );
}

export default function AdminServicios() {
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [nuevo, setNuevo] = useState({ nombre: "", precio: "", duracion_min: "30" });
  const { datos, cargando, error } = useCargar(listarTodosServicios, [version]);

  async function agregar(e) {
    e.preventDefault();
    if (nuevo.nombre.trim().length < 2) return setAviso({ tipo: "error", texto: "Escribe el nombre del servicio." });
    try {
      await crearServicio({ nombre: nuevo.nombre.trim(), precio: Number(nuevo.precio || 0), duracion_min: Number(nuevo.duracion_min || 30) });
      setNuevo({ nombre: "", precio: "", duracion_min: "30" }); setAviso({ tipo: "ok", texto: "Servicio agregado." }); setVersion((v) => v + 1);
    } catch (err) { setAviso({ tipo: "error", texto: mensajeAdmin(err) }); }
  }

  return (
    <>
      <section className={panel}>
        <h2 className="mb-3 text-xl font-bold text-oro">Servicios</h2>
        <Aviso aviso={aviso} />
        {cargando && <p className="text-stone-400">Cargando…</p>}
        {error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar los servicios." }} />}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className={th}>Nombre</th><th className={th}>Precio</th><th className={th}>Duración</th><th className={th}>Estado</th><th className={th}></th></tr></thead>
            <tbody>{(datos || []).map((s) => <Fila key={s.id + "-" + version} s={s} onAviso={setAviso} onHecho={() => setVersion((v) => v + 1)} />)}</tbody>
          </table>
        </div>
      </section>
      <section className={panel}>
        <h2 className="mb-3 text-lg font-bold text-oro">Agregar servicio</h2>
        <form onSubmit={agregar} className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-stone-300">Nombre<input aria-label="Nombre del nuevo servicio" className={inp + " block"} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} /></label>
          <label className="text-sm text-stone-300">Precio<input aria-label="Precio del nuevo servicio" type="number" min="0" className={inp + " block w-28"} value={nuevo.precio} onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })} /></label>
          <label className="text-sm text-stone-300">Minutos<input aria-label="Minutos del nuevo servicio" type="number" min="5" max="240" className={inp + " block w-24"} value={nuevo.duracion_min} onChange={(e) => setNuevo({ ...nuevo, duracion_min: e.target.value })} /></label>
          <button type="submit" className={btn}>Agregar</button>
        </form>
      </section>
    </>
  );
}
