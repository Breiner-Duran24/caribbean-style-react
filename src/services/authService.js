import { supabase } from "../lib/supabase";

export async function iniciarSesion(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function cerrarSesion() {
  await supabase.auth.signOut();
}
// Devuelve { rol, barbero_id?, nombre? } o null.
export async function miPerfil() {
  const { data } = await supabase.rpc("mi_rol");
  return data && data.rol ? data : null;
}
export async function miRol() {
  const p = await miPerfil();
  return p ? p.rol : null;
}
export async function haySesion() {
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

export async function recuperarContrasena(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname,
  });
  if (error) throw error;
}

export async function cambiarContrasena(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}
