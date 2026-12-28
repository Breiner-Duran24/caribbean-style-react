import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { leerToken, miCita, cancelarMiCita } from "../services/citasService";
import { motivoValido } from "../utils/validaciones";
import Tarjeta from "../components/Tarjeta";
import Boton from "../components/Boton";
import Alerta from "../components/Alerta";
import { estiloInput } from "../components/Campo";

export default function MiCita() {
  const [cita, setCita] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [motivo, setMotivo] = useState("");
  const [msg, setMsg] = useState("");

  async function cargar() {
    const t = leerToken();
    if (!t) { setCargando(false); return; }
    try { setCita(await miCita(t)); } catch { setCita(null); }
    setCargando(false);
  }
  useEffect(() => { cargar(); }, []);

  async function cancelar() {
    if (!motivoValido(motivo)) return setMsg("Escribe el motivo de la cancelación (mínimo 8 letras).");
    try { await cancelarMiCita(leerToken(), motivo.trim()); setMotivo(""); setMsg("Tu cita fue cancelada. ¡Gracias por avisar!"); cargar(); }
    catch { setMsg("No se pudo cancelar. Llámanos al 304 295 5886."); }
  }

  if (cargando) return <p>Cargando…</p>;
  const activa = cita && !["cancelada", "no asistio", "completada"].includes(cita.estado);
  return (
    <Tarjeta titulo="Mi cita">
      {activa ? (
        <>
          <p><b>{cita.servicio}</b> con {cita.barbero}</p>
          <p>{cita.fecha} a las {cita.hora}</p>
          <textarea className={estiloInput + " mt-3"} placeholder="Motivo de cancelación" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <Boton secundario onClick={cancelar}>Cancelar cita</Boton>
        </>
      ) : (
        <p>No tienes una cita activa. <Link to="/reservar" className="text-oro-oscuro">Reserva una</Link>.</p>
      )}
      <Alerta tipo={msg.startsWith("Tu cita") ? "ok" : "error"}>{msg}</Alerta>
    </Tarjeta>
  );
}
