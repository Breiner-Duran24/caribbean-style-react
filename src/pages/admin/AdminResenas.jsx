import { useState } from "react";
import { listarTodasResenas, aprobarResena, eliminarResena, mensajeAdmin } from "../../services/adminService";
import { useCargar } from "../../hooks/useCargar";
import Aviso from "../../components/admin/Aviso";
import { panel, btn, btnSec, btnPeligro } from "../../components/admin/estilos";

export default function AdminResenas() {
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const { datos, cargando, error } = useCargar(listarTodasResenas, [version]);

  async function ejecutar(fn, okTxt) {
    try { await fn(); setAviso({ tipo: "ok", texto: okTxt }); setVersion((v) => v + 1); }
    catch (e) { setAviso({ tipo: "error", texto: mensajeAdmin(e) }); }
  }
  const lista = datos || [];
  const pendientes = lista.filter((r) => !r.aprobada).length;

  return (
    <section className={panel}>
      <h2 className="mb-1 text-xl font-bold text-oro">Reseñas</h2>
      <p className="mb-3 text-sm text-stone-400">{pendientes} pendiente(s) de aprobar. Solo las aprobadas se muestran en el sitio.</p>
      <Aviso aviso={aviso} />
      {cargando && <p className="text-stone-400">Cargando…</p>}
      {error && <Aviso aviso={{ tipo: "error", texto: "No se pudieron cargar las reseñas." }} />}
      {!cargando && lista.length === 0 && <p className="text-stone-300">Aún no hay reseñas.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {lista.map((r) => (
          <article key={r.id} className="rounded-xl border border-white/10 p-4">
            <p><span className="text-oro">{"★".repeat(r.estrellas)}</span> <b>{r.nombre}</b></p>
            <p className="mt-1 text-sm text-stone-200">“{r.texto}”</p>
            <p className="mt-2 text-xs text-stone-400">{r.aprobada ? "Publicada" : "Pendiente de aprobar"}</p>
            <div className="mt-3 flex gap-2">
              {r.aprobada
                ? <button className={btnSec} onClick={() => ejecutar(() => aprobarResena(r.id, false), "Reseña ocultada.")}>Ocultar</button>
                : <button className={btn} onClick={() => ejecutar(() => aprobarResena(r.id, true), "Reseña publicada.")}>Aprobar</button>}
              <button className={btnPeligro} onClick={() => ejecutar(() => eliminarResena(r.id), "Reseña eliminada.")}>Eliminar</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
