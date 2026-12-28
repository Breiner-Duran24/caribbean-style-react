import { supabase } from "../lib/supabase";

const CLAVE_TOKEN = "cs_token";

export function guardarToken(t) {
  try { localStorage.setItem(CLAVE_TOKEN, t); } catch { /* sin almacenamiento */ }
}
export function leerToken() {
  try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; }
}

// Consulta las horas libres de un dia (funcion SQL "disponibilidad").
export async function horasDisponibles({ fecha, servicioId, barberoId }) {
  const { data, error } = await supabase.rpc("disponibilidad", {
    p_fecha: fecha,
    p_servicio: servicioId,
    p_barbero: barberoId || null,
  });
  if (error) throw error;
  return [...new Set((data || []).map((r) => r.hora))].sort();
}

// Crea la cita (funcion SQL "crear_cita"): valida, comprueba cruces y guarda.
export async function crearCita({ cliente, telefono, servicioId, barberoId, fecha, hora }) {
  const token = crypto.randomUUID();
  const { data, error } = await supabase.rpc("crear_cita", {
    p_token: token,
    p_cliente: cliente,
    p_telefono: telefono,
    p_servicio: servicioId,
    p_barbero: barberoId || null,
    p_fecha: fecha,
    p_hora: hora,
    p_acepta: true,
  });
  if (error) throw error;
  guardarToken(token);
  return data;
}

export async function miCita(token) {
  const { data, error } = await supabase.rpc("mi_cita", { p_token: token });
  if (error) throw error;
  return (data && data[0]) || null;
}

export async function cancelarMiCita(token, motivo) {
  const { error } = await supabase.rpc("cancelar_cita", { p_token: token, p_motivo: motivo });
  if (error) throw error;
}

// ---- Administrador ----
export async function listarCitas({ desde, hasta, estado }) {
  let q = supabase.from("citas").select("*").gte("fecha", desde).lte("fecha", hasta).order("inicio").limit(500);
  if (estado) q = q.eq("estado", estado);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

export async function adminCancelar(id, motivo) {
  const { error } = await supabase.rpc("admin_cancelar_cita", { p_cita: id, p_motivo: motivo });
  if (error) throw error;
}

export async function marcarLlegada(id) {
  const { error } = await supabase.rpc("marcar_llegada", { p_cita: id });
  if (error) throw error;
}
