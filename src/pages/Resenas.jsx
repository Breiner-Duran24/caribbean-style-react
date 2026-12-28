import { useState } from "react";
import { listarResenas, crearResena } from "../services/resenasService";
import { useCargar } from "../hooks/useCargar";
import { limpiarNombre } from "../utils/validaciones";
import Tarjeta from "../components/Tarjeta";
import Campo, { estiloInput } from "../components/Campo";
import Boton from "../components/Boton";
import Alerta from "../components/Alerta";

export default function Resenas() {
  const { datos, cargando } = useCargar(listarResenas);
  const [nombre, setNombre] = useState("");
  const [texto, setTexto] = useState("");
  const [estrellas, setEstrellas] = useState(5);
  const [msg, setMsg] = useState("");

  async function enviar(e) {
    e.preventDefault();
    if (nombre.trim().length < 2 || texto.trim().length < 5) return setMsg("Completa tu nombre y tu comentario.");
    try { await crearResena({ nombre: nombre.trim(), texto: texto.trim(), estrellas }); setNombre(""); setTexto(""); setMsg("¡Gracias! Tu reseña se publicará cuando sea aprobada."); }
    catch { setMsg("No se pudo enviar la reseña."); }
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Reseñas</h1>
      {cargando && <p>Cargando…</p>}
      {datos && datos.length === 0 && <p className="text-stone-400">Aún no hay reseñas. ¡Sé el primero!</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {(datos || []).map((r) => (
          <blockquote key={r.id} className="rounded-2xl bg-white p-4 text-neutral-900">
            <span className="text-oro-oscuro">{"★".repeat(r.estrellas)}</span> “{r.texto}”
            <footer className="text-sm text-neutral-500">{r.nombre}</footer>
          </blockquote>
        ))}
      </div>
      <Tarjeta titulo="Deja tu reseña" className="mt-6">
        <form onSubmit={enviar}>
          <Campo etiqueta="Tu nombre"><input className={estiloInput} value={nombre} onChange={(e) => setNombre(limpiarNombre(e.target.value))} /></Campo>
          <Campo etiqueta="Estrellas">
            <select className={estiloInput} value={estrellas} onChange={(e) => setEstrellas(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Comentario"><textarea className={estiloInput} value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
          <Boton type="submit">Enviar reseña</Boton>
          <Alerta tipo={msg.startsWith("¡Gracias") ? "ok" : "error"}>{msg}</Alerta>
        </form>
      </Tarjeta>
    </>
  );
}
