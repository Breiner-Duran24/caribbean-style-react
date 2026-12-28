import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { listarServicios, listarBarberos } from "../services/serviciosService";
import { horasDisponibles, crearCita } from "../services/citasService";
import { limpiarNombre, limpiarTelefono, nombreValido, telefonoValido } from "../utils/validaciones";
import { hoyISO, mensajeError } from "../utils/formato";
import Tarjeta from "../components/Tarjeta";
import Campo, { estiloInput } from "../components/Campo";
import Boton from "../components/Boton";
import Alerta from "../components/Alerta";

export default function Reservar() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [servicios, setServicios] = useState([]);
  const [barberos, setBarberos] = useState([]);
  const [servicioId, setServicioId] = useState(params.get("servicio") || "");
  const [barberoId, setBarberoId] = useState("");
  const [fecha, setFecha] = useState(hoyISO());
  const [horas, setHoras] = useState([]);
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarServicios().then((s) => { setServicios(s); setServicioId((p) => p || String(s[0]?.id ?? "")); }).catch(() => {});
    listarBarberos().then(setBarberos).catch(() => {});
  }, []);

  useEffect(() => {
    if (!servicioId || !fecha) return;
    horasDisponibles({ fecha, servicioId: Number(servicioId), barberoId })
      .then((h) => { setHoras(h); setHora(h[0] || ""); })
      .catch(() => { setHoras([]); setHora(""); });
  }, [servicioId, fecha, barberoId]);

  async function enviar(e) {
    e.preventDefault();
    if (!nombreValido(nombre)) return setMsg("Escribe tu nombre y apellido reales (por ejemplo: Carlos Pérez).");
    if (!telefonoValido(telefono)) return setMsg("El celular es obligatorio: 10 números que empiecen por 3.");
    if (!acepta) return setMsg("Para reservar debes aceptar el tratamiento de tus datos personales.");
    if (!hora) return setMsg("Elige otro día: no quedan horas disponibles.");
    setEnviando(true); setMsg("Guardando…");
    try {
      await crearCita({ cliente: nombre.trim().replace(/\s+/g, " "), telefono, servicioId: Number(servicioId), barberoId, fecha, hora });
      navigate("/mi-cita");
    } catch (err) {
      setMsg(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta titulo="Reservar cita">
      <form onSubmit={enviar} noValidate>
        <Campo etiqueta="Nombre y apellido">
          <input className={estiloInput} value={nombre} onChange={(e) => setNombre(limpiarNombre(e.target.value))} />
        </Campo>
        <Campo etiqueta="Celular (10 dígitos)">
          <input className={estiloInput} inputMode="numeric" value={telefono} onChange={(e) => setTelefono(limpiarTelefono(e.target.value))} />
        </Campo>
        <Campo etiqueta="Servicio">
          <select className={estiloInput} value={servicioId} onChange={(e) => setServicioId(e.target.value)}>
            {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Barbero">
          <select className={estiloInput} value={barberoId} onChange={(e) => setBarberoId(e.target.value)}>
            <option value="">Cualquiera disponible</option>
            {barberos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Fecha">
          <input type="date" className={estiloInput} min={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Campo>
        <Campo etiqueta="Hora">
          <select className={estiloInput} value={hora} onChange={(e) => setHora(e.target.value)}>
            {horas.length === 0 && <option value="">No hay horas disponibles este día</option>}
            {horas.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Campo>
        <label className="mt-4 flex items-start gap-2 text-sm text-neutral-700">
          <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-1 w-auto" />
          Acepto el tratamiento de mis datos personales para gestionar mi cita.
        </label>
        <Boton type="submit" disabled={enviando}>Confirmar reserva</Boton>
        <Alerta>{msg}</Alerta>
      </form>
    </Tarjeta>
  );
}
