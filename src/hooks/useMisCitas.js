import { useCallback, useEffect, useRef, useState } from "react";
import { misCitas, marcarLlegada, barberoCambiarEstado } from "../services/citasService";
import { mensajeErrorEstado } from "../utils/formato";

const CADA_MS = 20000;

// Citas del barbero que inicio sesion: las carga, las refresca cada 20 s y permite cambiar su estado.
export function useMisCitas() {
  const [citas, setCitas] = useState(null);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const ultima = useRef(0);

  const cargar = useCallback(async () => {
    const n = ++ultima.current; // solo cuenta la respuesta de la consulta mas reciente
    try {
      const datos = await misCitas();
      if (n === ultima.current) { setCitas(datos); setErrorCarga(""); }
    } catch {
      if (n === ultima.current) setErrorCarga("No se pudieron cargar tus citas.");
    }
  }, []);

  useEffect(() => {
    cargar();
    const reloj = setInterval(() => { if (!document.hidden) cargar(); }, CADA_MS);
    return () => { clearInterval(reloj); ultima.current++; };
  }, [cargar]);

  async function ejecutar(accion) {
    setOcupado(true);
    setErrorAccion("");
    try { await accion(); } catch (e) { setErrorAccion(mensajeErrorEstado(e)); }
    await cargar();
    setOcupado(false);
  }

  return {
    citas,
    error: errorAccion || errorCarga,
    acciones: {
      ocupado,
      llego: (c) => ejecutar(() => marcarLlegada(c.id)),
      iniciar: (c) => ejecutar(() => barberoCambiarEstado(c.id, "en curso")),
      completar: (c) => ejecutar(() => barberoCambiarEstado(c.id, "completada")),
    },
  };
}
