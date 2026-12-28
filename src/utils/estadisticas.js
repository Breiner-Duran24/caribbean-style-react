import { sumarDias } from "./fechas";

export const esMuerta = (c) => c.estado === "cancelada" || c.estado === "no asistio";

// Resumen de un conjunto de citas. Todo se calcula con datos reales.
export function resumenDe(L) {
  const n = (e) => L.filter((c) => c.estado === e).length;
  const comp = L.filter((c) => c.estado === "completada");
  const resueltas = comp.length + n("cancelada") + n("no asistio");
  return {
    total: L.length,
    pend: n("pendiente"),
    curso: n("en curso"),
    comp: comp.length,
    canc: n("cancelada"),
    ina: n("no asistio"),
    ing: comp.reduce((t, c) => t + c.precio, 0),
    cumpl: resueltas ? Math.round((comp.length * 100) / resueltas) : null,
  };
}
export const pct = (v) => (v == null ? "—" : v + " %");

export function porDia(L, a, z) {
  const filas = [];
  for (let d = a; d <= z; d = sumarDias(d, 1)) filas.push({ fecha: d, r: resumenDe(L.filter((c) => c.fecha === d)) });
  return filas;
}
export function porBarbero(L, nombres) {
  return [...new Set(L.map((c) => c.barbero_id))].map((id) => {
    const m = L.filter((c) => c.barbero_id === id);
    return { nombre: id ? nombres[id] || m[0].barbero : "Sin asignar", r: resumenDe(m) };
  });
}
export function porServicio(L) {
  const sv = {};
  L.filter((c) => !esMuerta(c)).forEach((c) => { sv[c.servicio] = (sv[c.servicio] || 0) + 1; });
  return Object.entries(sv).sort((x, y) => y[1] - x[1]);
}
