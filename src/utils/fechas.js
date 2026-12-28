// Utilidades de fechas (todo en hora de Colombia, formato AAAA-MM-DD).
export const NDIA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const mins = (t) => { const p = String(t).split(":"); return +p[0] * 60 + +p[1]; };
export const diaSemana = (f) => new Date(f + "T12:00").getDay();
export function sumarDias(f, n) {
  const d = new Date(f + "T12:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
// Hora "HH:MM" (24 h, Bogotá) de una marca de tiempo ISO.
export const hm = (iso) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "America/Bogota" });
export const fechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "short", timeStyle: "short" }) : "—";

// Rango de un periodo (dia | semana | mes) alrededor de una fecha. La semana empieza el lunes.
export function rangoPeriodo(tipo, f) {
  if (tipo === "dia") return [f, f];
  if (tipo === "semana") {
    const s = sumarDias(f, -((diaSemana(f) + 6) % 7));
    return [s, sumarDias(s, 6)];
  }
  const d = new Date(f.slice(0, 7) + "-01T12:00");
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  return [f.slice(0, 8) + "01", d.toISOString().slice(0, 10)];
}

// Motivo por el que un barbero no puede atender a esa hora ("" si está libre).
export function bloqueo({ barberoId, fecha, minutos, horarios, descansos, libres }) {
  const w = diaSemana(fecha);
  if (libres.some((l) => l.barbero_id === barberoId && l.fecha === fecha)) return "Día libre";
  const h = horarios.find((x) => x.barbero_id === barberoId && x.dia === w);
  if (!h || minutos < mins(h.inicio) || minutos >= mins(h.fin)) return "Fuera de horario";
  if (descansos.some((x) => x.barbero_id === barberoId && (x.dia == null || x.dia === w) && minutos >= mins(x.inicio) && minutos < mins(x.fin))) return "Almuerzo";
  return "";
}
