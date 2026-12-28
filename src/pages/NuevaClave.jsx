import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { cambiarContrasena } from "../services/authService";

const input =
  "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder-stone-500 focus:border-oro focus:outline-none focus:ring-2 focus:ring-oro/40";

export default function NuevaClave() {
  const { terminarRecuperacion } = useAuth();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    if (a.length < 8) return setMsg("La contraseña debe tener al menos 8 caracteres.");
    if (a !== b) return setMsg("Las dos contraseñas no coinciden.");
    setEnviando(true);
    try {
      await cambiarContrasena(a);
      window.location.hash = "#/admin";
      terminarRecuperacion();
    } catch {
      setMsg("No se pudo cambiar. El enlace pudo vencer: pide uno nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto mt-16 max-w-md px-5">
      <div className="rounded-3xl border border-oro/30 bg-white/5 p-8">
        <img src="/logo.jpg" alt="" className="mx-auto h-20 w-20 rounded-full border-2 border-oro" />
        <h1 className="mt-4 text-center text-2xl font-bold">Crea tu nueva contraseña</h1>
        <form onSubmit={enviar} noValidate className="mt-6">
          <label htmlFor="n1" className="mb-1 block text-sm text-stone-300">Nueva contraseña (mínimo 8 caracteres)</label>
          <input id="n1" type="password" autoComplete="new-password" className={input} value={a} onChange={(e) => setA(e.target.value)} />
          <label htmlFor="n2" className="mb-1 mt-4 block text-sm text-stone-300">Repítela</label>
          <input id="n2" type="password" autoComplete="new-password" className={input} value={b} onChange={(e) => setB(e.target.value)} />
          {msg && <p role="alert" className="mt-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-300">{msg}</p>}
          <button type="submit" disabled={enviando} className="mt-6 w-full rounded-full bg-oro py-3 font-bold text-black disabled:opacity-60">
            {enviando ? "Guardando…" : "Guardar contraseña"}
          </button>
        </form>
      </div>
    </div>
  );
}
