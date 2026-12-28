export function pesos(n) {
  return "$" + Number(n).toLocaleString("es-CO");
}

export function hoyISO() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}

// Traduce los errores del servidor a mensajes entendibles.
export function mensajeError(error) {
  const e = (error && error.message) || "";
  if (/hora_no_disponible/.test(e)) return "Esa hora ya no está disponible. Elige otra.";
  if (/limite_citas/.test(e)) return "Ya tienes 3 citas pendientes con este celular.";
  if (/demasiados_intentos/.test(e))
    return "Hiciste muchas reservas seguidas. Intenta de nuevo más tarde o llámanos al 304 295 5886.";
  return "No se pudo guardar la reserva. Intenta de nuevo.";
}
