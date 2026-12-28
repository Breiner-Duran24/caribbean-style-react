import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Cliente unico de conexion. La clave publishable es publica por diseno:
// la seguridad real la dan las politicas RLS de la base de datos.
export const supabase = createClient(url || "http://localhost", key || "sin-clave");
