import { supabase } from "../lib/supabase";

export async function listarResenas() {
  const { data, error } = await supabase
    .from("resenas").select("*").eq("aprobada", true)
    .order("creado", { ascending: false }).limit(30);
  if (error) throw error;
  return data || [];
}

export async function crearResena({ nombre, texto, estrellas }) {
  const { error } = await supabase.rpc("crear_resena", { p_nombre: nombre, p_texto: texto, p_estrellas: estrellas });
  if (error) throw error;
}
