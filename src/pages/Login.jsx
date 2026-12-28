import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { recuperarContrasena } from "../services/authService";
import { correoValido } from "../utils/validaciones";

const input =
  "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder-stone-500 focus:border-oro focus:outline-none focus:ring-2 focus:ring-oro/40";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [ver, setVer] = useState(false);
  const [msg, setMsg] = useState({ tipo: "", texto: "" });
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    if (!correoValido(email) || !pass) return setMsg({ tipo: "error", texto: "Escribe tu correo y tu contraseña." });
    setEnviando(true);
    setMsg({ tipo: "", texto: "" });
    try {
      const rol = await login(email.trim(), pass);
      if (rol === "admin") navigate("/admin");
      else if (rol === "barbero") navigate("/barbero");
      else setMsg({ tipo: "error", texto: "Tu cuenta no tiene permisos asignados. Habla con el administrador." });
    } catch {
      setMsg({ tipo: "error", texto: "Correo o contraseña incorrectos." });
    } finally {
      setEnviando(false);
    }
  }

  async function olvide() {
    if (!correoValido(email)) return setMsg({ tipo: "error", texto: "Escribe primero tu correo arriba y vuelve a tocar este enlace." });
    try {
      await recuperarContrasena(email.trim());
      setMsg({ tipo: "ok", texto: "Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña." });
    } catch {
      setMsg({ tipo: "error", texto: "No se pudo enviar el correo. Intenta más tarde." });
    }
  }

  return (
    <div className="mx-auto mt-6 max-w-md">
      <div className="rounded-3xl border border-oro/30 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-8 shadow-2xl">
        <img src="/logo.jpg" alt="" className="mx-auto h-24 w-24 rounded-full border-2 border-oro" />
        <h1 className="mt-4 text-center text-2xl font-bold">Acceso del personal</h1>
        <p className="mt-1 text-center text-sm text-stone-400">Administrador y barberos</p>

        <form onSubmit={enviar} noValidate className="mt-6">
          <label htmlFor="correo" className="mb-1 block text-sm text-stone-300">Correo</label>
          <input id="correo" type="email" autoComplete="username" placeholder="tucorreo@ejemplo.com" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />

          <label htmlFor="clave" className="mb-1 mt-4 block text-sm text-stone-300">Contraseña</label>
          <div className="relative">
            <input id="clave" type={ver ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" className={input + " pr-24"} value={pass} onChange={(e) => setPass(e.target.value)} />
            <button type="button" onClick={() => setVer((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1 text-sm text-oro hover:bg-white/10">
              {ver ? "Ocultar" : "Mostrar"}
            </button>
          </div>

          {msg.texto && (
            <p role="alert" className={"mt-4 rounded-lg px-3 py-2 text-sm font-semibold " + (msg.tipo === "ok" ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300")}>
              {msg.texto}
            </p>
          )}

          <button type="submit" disabled={enviando} className="mt-6 w-full rounded-full bg-oro py-3 font-bold text-black hover:brightness-105 disabled:opacity-60">
            {enviando ? "Ingresando…" : "Ingresar"}
          </button>
          <button type="button" onClick={olvide} className="mt-4 block w-full text-center text-sm text-stone-400 underline hover:text-oro">
            Olvidé mi contraseña
          </button>
        </form>
      </div>
    </div>
  );
}
