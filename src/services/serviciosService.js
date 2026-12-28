import { supabase } from "../lib/supabase";

export async function listarServicios() {
  const { data, error } = await supabase.from("servicios").select("*").eq("activo", true).order("id");
  if (error) throw error;
  return data || [];
}

export async function listarBarberos() {
  const { data, error } = await supabase.from("barberos").select("*").eq("activo", true).order("creado");
  if (error) throw error;
  return data || [];
}
