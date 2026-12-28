// Reglas de validacion del formulario (mismas que la version original del sitio).

export function limpiarNombre(v) {
  return v
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, "")
    .toLowerCase()
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

export function limpiarTelefono(v) {
  return v.replace(/\D/g, "").slice(0, 10);
}

export function nombreValido(v) {
  const ws = v.trim().replace(/\s+/g, " ").split(" ");
  return (
    ws.length >= 2 &&
    ws[0].length >= 3 &&
    ws.every((w) => w.length >= 2 && /[aeiouáéíóúü]/i.test(w) && !/(.)\1\1/i.test(w))
  );
}

export function telefonoValido(v) {
  return /^3\d{9}$/.test(v);
}

export function motivoValido(v) {
  return v.trim().length >= 8;
}

export function correoValido(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}
