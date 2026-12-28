import { supabase } from "../lib/supabase";

const ok = ({ error }) => { if (error) throw error; };

// ---------- Citas ----------
export async function listarCitas({ desde, hasta, estado, barberoId }) {
  let q = supabase.from("citas").select("*").gte("fecha", desde).lte("fecha", hasta).order("inicio").limit(500);
  if (estado) q = q.eq("estado", estado);
  if (barberoId) q = q.eq("barbero_id", barberoId);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}
export const cambiarEstado = async (id, estado) => ok(await supabase.from("citas").update({ estado }).eq("id", id));
export const cambiarBarbero = async (id, barberoId) => ok(await supabase.rpc("admin_cambiar_barbero", { p_cita: id, p_barbero: barberoId }));
export const cancelarCita = async (id, motivo) => ok(await supabase.rpc("admin_cancelar_cita", { p_cita: id, p_motivo: motivo }));
export const marcarLlegada = async (id) => ok(await supabase.rpc("marcar_llegada", { p_cita: id }));
export const marcarInasistencia = async (id) => ok(await supabase.rpc("admin_marcar_inasistencia", { p_cita: id }));
export const eliminarCita = async (id) => ok(await supabase.from("citas").delete().eq("id", id));

// ---------- Servicios ----------
export async function listarTodosServicios() {
  const { data, error } = await supabase.from("servicios").select("*").order("id");
  if (error) throw error;
  return data || [];
}
export const crearServicio = async (s) => ok(await supabase.from("servicios").insert(s));
export const guardarServicio = async (id, s) => ok(await supabase.from("servicios").update(s).eq("id", id));

// ---------- Barberos ----------
export async function listarTodosBarberos() {
  const [b, a] = await Promise.all([
    supabase.from("barberos").select("*").order("creado"),
    supabase.from("barbero_accesos").select("*"),
  ]);
  if (b.error) throw b.error;
  const correos = Object.fromEntries((a.data || []).map((x) => [x.barbero_id, x.email]));
  return (b.data || []).map((x) => ({ ...x, email: correos[x.id] || "" }));
}
export const crearBarbero = async (nombre) => ok(await supabase.from("barberos").insert({ nombre }));
export const renombrarBarbero = async (id, nombre) => ok(await supabase.from("barberos").update({ nombre }).eq("id", id));
export const activarBarbero = async (id, activo) => ok(await supabase.from("barberos").update({ activo }).eq("id", id));
export const guardarCorreoBarbero = async (id, email) => ok(await supabase.from("barbero_accesos").upsert({ barbero_id: id, email }));

// ---------- Reseñas ----------
export async function listarTodasResenas() {
  const { data, error } = await supabase.from("resenas").select("*").order("creado", { ascending: false }).limit(200);
  if (error) throw error;
  return data || [];
}
export const aprobarResena = async (id, aprobada) => ok(await supabase.from("resenas").update({ aprobada }).eq("id", id));
export const eliminarResena = async (id) => ok(await supabase.from("resenas").delete().eq("id", id));

// Traduce errores de la base de datos a mensajes para el administrador.
export function mensajeAdmin(error) {
  const m = (error && error.message) || "";
  const c = error && error.code;
  if (/hora_no_disponible/.test(m)) return "Ese barbero no está disponible a esa hora (horario, almuerzo, día libre u otra cita).";
  if (c === "23P01") return "Ese horario ya fue ocupado por otra cita.";
  if (c === "23505") return "Ya existe un registro con ese valor (nombre o correo repetido).";
  if (c === "23514") return "Revisa los datos: hay un valor fuera del rango permitido.";
  return "No se pudo completar la acción. Intenta de nuevo.";
}

// ================= Etapa 2 =================
export const reprogramarCita = async (id, fecha, hora) => ok(await supabase.rpc("admin_reprogramar", { p_cita: id, p_fecha: fecha, p_hora: hora }));

export async function crearCitaAdmin({ cliente, telefono, servicioId, barberoId, fecha, hora, acepta }) {
  const { error } = await supabase.rpc("admin_crear_cita", {
    p_cliente: cliente, p_telefono: telefono || null, p_servicio: servicioId,
    p_barbero: barberoId, p_fecha: fecha, p_hora: hora, p_acepta: !!acepta,
  });
  if (error) throw error;
}

// Datos que necesita el calendario: citas del rango + horarios, descansos y días libres.
export async function cargarDatosAgenda(desde, hasta) {
  const [c, h, d, l] = await Promise.all([
    supabase.from("citas").select("*").gte("fecha", desde).lte("fecha", hasta).order("inicio"),
    supabase.from("horarios_barbero").select("*"),
    supabase.from("descansos").select("*"),
    supabase.from("dias_libres").select("*"),
  ]);
  if (c.error) throw c.error;
  return { citas: c.data || [], horarios: h.data || [], descansos: d.data || [], libres: l.data || [] };
}

// ---------- Horarios ----------
export async function cargarHorariosBarbero(barberoId) {
  const [h, d, l] = await Promise.all([
    supabase.from("horarios_barbero").select("*").eq("barbero_id", barberoId),
    supabase.from("descansos").select("*").eq("barbero_id", barberoId).is("dia", null),
    supabase.from("dias_libres").select("*").eq("barbero_id", barberoId).order("fecha"),
  ]);
  if (h.error) throw h.error;
  return { horarios: h.data || [], almuerzo: (d.data || [])[0] || null, libres: l.data || [] };
}
// dias: { 0..6: { trabaja, inicio, fin } }, almuerzo: { inicio, fin } | null
export async function guardarHorarioBarbero(barberoId, dias, almuerzo) {
  for (const w of [0, 1, 2, 3, 4, 5, 6]) {
    const d = dias[w];
    const r = d.trabaja
      ? await supabase.from("horarios_barbero").upsert({ barbero_id: barberoId, dia: w, inicio: d.inicio, fin: d.fin }, { onConflict: "barbero_id,dia" })
      : await supabase.from("horarios_barbero").delete().eq("barbero_id", barberoId).eq("dia", w);
    ok(r);
  }
  ok(await supabase.from("descansos").delete().eq("barbero_id", barberoId).is("dia", null));
  if (almuerzo) ok(await supabase.from("descansos").insert({ barbero_id: barberoId, dia: null, inicio: almuerzo.inicio, fin: almuerzo.fin, motivo: "Almuerzo" }));
}
export const agregarDiaLibre = async (barberoId, fecha) => ok(await supabase.from("dias_libres").upsert({ barbero_id: barberoId, fecha }));
export const quitarDiaLibre = async (barberoId, fecha) => ok(await supabase.from("dias_libres").delete().eq("barbero_id", barberoId).eq("fecha", fecha));

// ---------- Cancelaciones e inasistencias ----------
export async function leerConfiguracion() {
  const { data } = await supabase.from("configuracion").select("*");
  const cfg = { tolerancia_min: "5", cancelacion_automatica: "false" };
  (data || []).forEach((r) => { cfg[r.clave] = r.valor; });
  return cfg;
}
export const guardarConfiguracion = async (tolerancia, automatica) =>
  ok(await supabase.from("configuracion").upsert([
    { clave: "tolerancia_min", valor: String(tolerancia) },
    { clave: "cancelacion_automatica", valor: automatica ? "true" : "false" },
  ]));
export const procesarInasistencias = async () => { await supabase.rpc("procesar_inasistencias"); };
export async function cargarCancelaciones(hoy) {
  const [pe, ca, ia] = await Promise.all([
    supabase.from("citas").select("*").eq("estado", "pendiente").lte("fecha", hoy).order("inicio"),
    supabase.from("citas").select("*").eq("estado", "cancelada").order("cancelada_en", { ascending: false }).limit(200),
    supabase.from("citas").select("*").eq("estado", "no asistio").order("inasistencia_en", { ascending: false }).limit(200),
  ]);
  if (pe.error || ca.error || ia.error) throw pe.error || ca.error || ia.error;
  return { pendientes: pe.data || [], canceladas: ca.data || [], inasistencias: ia.data || [] };
}

// ---------- Historial ----------
export async function listarHistorial(operacion) {
  let q = supabase.from("auditoria").select("*").eq("tabla", "citas").order("creado", { ascending: false }).limit(300);
  if (operacion) q = q.eq("operacion", operacion);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

// ---------- Estadísticas ----------
export async function citasDelPeriodo(desde, hasta) {
  const { data, error } = await supabase.from("citas").select("*").gte("fecha", desde).lte("fecha", hasta).order("inicio").limit(5000);
  if (error) throw error;
  return data || [];
}

// ---------- Crear cuenta de acceso de un barbero (función segura de Supabase) ----------
const MSG_CUENTA = {
  no_autorizado: "No tienes permiso para crear cuentas.",
  datos_invalidos: "Revisa el correo y la contraseña (mínimo 8 caracteres, con letras y números).",
  barbero_no_encontrado: "Ese barbero no existe o está inactivo.",
  correo_en_uso: "Ese correo ya está asignado a otro barbero.",
  no_se_pudo_crear: "No se pudo crear la cuenta. Intenta de nuevo.",
  no_se_pudo_vincular: "La cuenta se creó, pero no se pudo vincular al barbero. Guarda el correo en la tarjeta del barbero.",
};
export async function crearCuentaBarbero(barberoId, email, password) {
  const { data, error } = await supabase.functions.invoke("crear-barbero", { body: { barbero_id: barberoId, email, password } });
  if (error) {
    let codigo = "";
    try { codigo = (await error.context.json()).error; } catch { /* sin detalle */ }
    throw new Error(MSG_CUENTA[codigo] || 'No se pudo crear la cuenta. Verifica que la función "crear-barbero" esté publicada en Supabase.');
  }
  return data;
}
export function claveAleatoria() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz", N = "23456789", T = A + N;
  const r = new Uint32Array(12);
  crypto.getRandomValues(r);
  const s = [...r].map((x) => T[x % T.length]);
  s[0] = A[r[0] % A.length];
  s[1] = N[r[1] % N.length];
  return s.join("");
}

// Mensajes extra de la etapa 2
const base = mensajeAdmin;
export function mensajeAdminCompleto(error) {
  const m = (error && error.message) || "";
  if (/solo_pendientes/.test(m)) return "Solo se pueden reprogramar citas pendientes.";
  if (/datos_invalidos/.test(m)) return "Revisa los datos: nombre y, si lo pones, celular de 10 números que empiece por 3.";
  if (/no_autorizado/.test(m)) return "No tienes permiso para hacer esto.";
  if (/consentimiento_requerido/.test(m)) return "Falta la autorización de datos del cliente.";
  if (/motivo_requerido/.test(m)) return "Escribe el motivo de la cancelación (mínimo 8 letras).";
  if (/no_cancelable/.test(m)) return "Esta cita ya no se puede cancelar.";
  if (/transicion_invalida/.test(m)) return "Ese cambio no es válido para el estado actual de la cita.";
  if (/cita_futura/.test(m)) return "La cita todavía no ha llegado a su hora.";
  return base(error);
}
