import { sumarDias } from "./fechas";

// Citas canceladas o con inasistencia: ya no ocupan la agenda.
export const estaAnulada = (c) => c.estado === "cancelada" || c.estado === "no asistio";

export const etiquetaEstado = (estado) => (estado === "no asistio" ? "no asistió" : estado);

// Totales de una lista de citas. Cumplimiento = completadas ÷ (completadas + canceladas + inasistencias).
export function resumenCitas(citas) {
  const contar = (estado) => citas.filter((c) => c.estado === estado).length;
  const completadas = contar("completada");
  const canceladas = contar("cancelada");
  const inasistencias = contar("no asistio");
  const cerradas = completadas + canceladas + inasistencias;
  return {
    total: citas.length,
    pendientes: contar("pendiente"),
    enCurso: contar("en curso"),
    completadas,
    canceladas,
    inasistencias,
    ingresos: citas.filter((c) => c.estado === "completada").reduce((t, c) => t + c.precio, 0),
    cumplimiento: cerradas ? Math.round((completadas * 100) / cerradas) : null,
  };
}

// Un resumen por cada día del rango, incluidos los días sin citas.
export function resumenPorDia(citas, desde, hasta) {
  const dias = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    dias.push({ fecha: f, ...resumenCitas(citas.filter((c) => c.fecha === f)) });
  }
  return dias;
}
