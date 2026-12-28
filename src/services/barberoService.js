import { supabase } from "../lib/supabase";

// Las reglas de seguridad (RLS) hacen que cada barbero solo reciba SUS citas.
export async function listarMisCitas() {
  const { data, error } = await supabase.from("citas").select("*").order("inicio").limit(1000);
  if (error) throw error;
  return data || [];
}

export async function cambiarEstadoCita(id, estado) {
  const { error } = await supabase.rpc("barbero_cambiar_estado", { p_cita: id, p_estado: estado });
  if (error) throw error;
}

export async function registrarLlegada(id) {
  const { error } = await supabase.rpc("marcar_llegada", { p_cita: id });
  if (error) throw error;
}

export function mensajeBarbero(error) {
  const m = (error && error.message) || "";
  if (/cita_futura/.test(m)) return "Solo puedes iniciar o completar citas de hoy.";
  if (/transicion_invalida/.test(m)) return "Ese cambio de estado no es válido.";
  if (/no_autorizado/.test(m)) return "Esa cita no es tuya.";
  return "No se pudo completar la acción. Intenta de nuevo.";
}

// Cálculos de resumen (sin datos inventados: todo sale de las citas reales).
export const esMuerta = (c) => c.estado === "cancelada" || c.estado === "no asistio";

export function resumir(citas, hoy) {
  const activas = citas.filter((c) => !esMuerta(c));
  const terminadas = citas.filter((c) => c.estado === "completada");
  const vivas = activas.filter((c) => c.estado !== "completada");
  const porServicio = {};
  terminadas.forEach((c) => {
    porServicio[c.servicio] = porServicio[c.servicio] || { servicio: c.servicio, cantidad: 0, total: 0 };
    porServicio[c.servicio].cantidad += 1;
    porServicio[c.servicio].total += c.precio;
  });
  return {
    hoy: activas.filter((c) => c.fecha === hoy),
    proximas: vivas.filter((c) => c.fecha > hoy),
    atrasadas: vivas.filter((c) => c.fecha < hoy),
    pendientes: activas.filter((c) => c.estado === "pendiente").length,
    enCurso: activas.filter((c) => c.estado === "en curso").length,
    terminadas,
    canceladas: citas.filter(esMuerta),
    totalGenerado: terminadas.reduce((t, c) => t + c.precio, 0),
    porServicio: Object.values(porServicio).sort((a, b) => b.total - a.total),
  };
}
